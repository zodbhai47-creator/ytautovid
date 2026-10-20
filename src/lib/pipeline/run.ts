import type { Project } from '@/types/timeline'
import type { PipelineStepId } from '@/types/generation'
import { deleteAsset, listAssets, saveProject, type StoredAsset } from '@/lib/db'
import { styleConfig } from '@/lib/styleConfig'
import { extractSpeech } from '@/lib/pipeline/audio'
import { transcribe } from '@/lib/pipeline/transcribe'
import { buildCuts, passthroughCuts } from '@/lib/pipeline/cuts'
import { directPlan } from '@/lib/pipeline/director'
import { searchPlan } from '@/lib/pipeline/search'
import { verifyPlan } from '@/lib/pipeline/verify'
import { assembleTimeline } from '@/lib/pipeline/assemble'
import { validateTimeline } from '@/lib/pipeline/validate'
import {
  readAudio,
  readCuts,
  readDirector,
  readSearch,
  readTranscript,
  readVerify,
} from '@/lib/pipeline/read'

export interface GenerationOptions {
  onProgress: (label: string) => void
  onProject: (project: Project) => void
}

export interface GenerationResult {
  project: Project
  assets: StoredAsset[]
}

/**
 * Runs the browser pipeline step by step. Every completed step is persisted,
 * so a failed API call resumes at that step instead of redoing transcription.
 */
export async function runGeneration(
  initial: Project,
  initialAssets: StoredAsset[],
  options: GenerationOptions,
): Promise<GenerationResult> {
  let project = initial
  let assets = initialAssets
  let current: PipelineStepId | null = null
  const style = styleConfig(project.styleId)

  const save = async () => {
    project = { ...project, updatedAt: Date.now() }
    await saveProject(project)
    options.onProject(project)
  }

  const start = async (step: PipelineStepId) => {
    current = step
    project = {
      ...project,
      status: 'generating',
      pipeline: { ...project.pipeline, [step]: { status: 'running' } },
    }
    await save()
  }

  const commit = async (step: PipelineStepId, result: { project: Project; data: unknown }) => {
    project = {
      ...result.project,
      pipeline: { ...result.project.pipeline, [step]: { status: 'done', data: result.data } },
      updatedAt: Date.now(),
    }
    assets = await listAssets(project.id)
    await saveProject(project)
    options.onProject(project)
  }

  try {
    let audio = readAudio(project)
    if (!audio || !assets.some((asset) => asset.id === audio?.assetId)) {
      await start('audio')
      const result = await extractSpeech(project, assets, options.onProgress)
      await commit('audio', result)
      audio = result.data
    }

    let transcript = readTranscript(project)
    if (!transcript) {
      await start('transcribe')
      const result = await transcribe(project, assets, audio, options.onProgress)
      await commit('transcribe', result)
      transcript = result.data
    }

    let cuts = readCuts(project)
    const voiceoverPassthrough = project.mode === 'voiceover' && (!cuts || !cuts.skipped)
    if (voiceoverPassthrough) {
      await start('cuts')
      options.onProgress('Voiceover mode · keeping the full voice track')
      const result = passthroughCuts(project, transcript, audio)
      await commit('cuts', result)
      cuts = result.data
    } else if (!cuts || !assets.some((asset) => asset.id === cuts?.cutAssetId)) {
      await start('cuts')
      const result = await buildCuts(project, assets, transcript, audio, style, options.onProgress)
      await commit('cuts', result)
      cuts = result.data
    }

    let director = readDirector(project)
    if (!director) {
      await start('director')
      const result = await directPlan(project, cuts, style, options.onProgress)
      await commit('director', result)
      director = result.data
    }

    let search = readSearch(project)
    if (!search) {
      await start('search')
      const result = await searchPlan(project, director.plan.beats, style.aspect, options.onProgress)
      await commit('search', result)
      search = result.data
    }

    let verify = readVerify(project)
    if (!verify) {
      await start('verify')
      const result = await verifyPlan(project, director.plan, search, options.onProgress)
      await commit('verify', result)
      verify = result.data
    }

    await start('assemble')
    const assembled = await assembleTimeline(
      project,
      cuts,
      director.plan,
      search,
      verify,
      style,
      options.onProgress,
    )
    await commit('assemble', assembled)

    await start('validate')
    const validated = await validateTimeline(project, options.onProgress)
    await commit('validate', validated)

    project = { ...project, status: 'ready' }
    await save()
    options.onProgress('Draft ready')
    return { project, assets: await listAssets(project.id) }
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 500) : 'Generation failed.'
    project = {
      ...project,
      status: 'error',
      pipeline: current
        ? { ...project.pipeline, [current]: { status: 'error', error: message } }
        : project.pipeline,
      updatedAt: Date.now(),
    }
    await saveProject(project).catch(() => undefined)
    options.onProject(project)
    throw error
  }
}

/** Clears derived outputs so Generate can run a fresh pass without duplicates. */
export async function resetGeneration(project: Project): Promise<Project> {
  const stored = await listAssets(project.id)
  const derived = stored.filter((asset) => asset.derived)
  for (const asset of derived) await deleteAsset(asset.id)
  const derivedIds = new Set(derived.map((asset) => asset.id))

  const pipeline = { ...project.pipeline }
  for (const step of ['audio', 'transcribe', 'cuts', 'director', 'search', 'verify', 'assemble', 'validate'] as const) {
    pipeline[step] = { status: 'todo' }
  }

  const next: Project = {
    ...project,
    status: 'draft',
    timeline: undefined,
    pipeline,
    assets: project.assets.filter((asset) => asset.origin !== 'stock' && !derivedIds.has(asset.id)),
    updatedAt: Date.now(),
  }
  await saveProject(next)
  return next
}

export function generationComplete(project: Project): boolean {
  return (
    Boolean(project.timeline) &&
    ['audio', 'transcribe', 'cuts', 'director', 'search', 'verify', 'assemble', 'validate'].every(
      (step) => project.pipeline[step as PipelineStepId].status === 'done',
    )
  )
}
