import { nanoid } from 'nanoid'
import type { AssetRef, Project } from '@/types/timeline'
import {
  deleteAsset,
  deleteProject,
  listAssets,
  putAsset,
  requestPersistentStorage,
  saveProject,
  type StoredAsset,
} from '@/lib/db'
import { styleSummary } from '@/lib/stylePresets'
import { IngestError } from '@/lib/ingestError'
import { classifyFiles, type ClassifiedFiles } from '@/lib/mediaFiles'
import { probeAudio, probeVideo } from '@/lib/mediaProbe'

export { IngestError } from '@/lib/ingestError'
export { classifyFiles } from '@/lib/mediaFiles'

export const MAX_UPLOAD_BYTES = 4 * 1024 ** 3

export interface IngestSummary {
  fileCount: number
  /** Total duration of uploaded files in seconds. */
  duration: number
  width: number
  height: number
  thumbnail?: string
}

export type ProgressHandler = (label: string) => void

export function defaultProjectName(file: File): string {
  const base = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
  return (base || 'Untitled project').slice(0, 80)
}

export function emptyPipeline(): Project['pipeline'] {
  return {
    ingest: { status: 'todo' },
    audio: { status: 'todo' },
    transcribe: { status: 'todo' },
    cuts: { status: 'todo' },
    director: { status: 'todo' },
    search: { status: 'todo' },
    verify: { status: 'todo' },
    assemble: { status: 'todo' },
    validate: { status: 'todo' },
  }
}

export function readIngest(project: Project): IngestSummary | null {
  const data = project.pipeline.ingest.data
  if (!data || typeof data !== 'object') return null
  const record = data as Record<string, unknown>
  const { fileCount, duration, width, height, thumbnail } = record
  if (typeof fileCount !== 'number' || typeof duration !== 'number') return null
  return {
    fileCount,
    duration,
    width: typeof width === 'number' ? width : 0,
    height: typeof height === 'number' ? height : 0,
    thumbnail: typeof thumbnail === 'string' && thumbnail.length > 0 ? thumbnail : undefined,
  }
}

function assertSize(files: File[]): void {
  const oversized = files.find((file) => file.size > MAX_UPLOAD_BYTES)
  if (oversized) {
    throw new IngestError(
      `"${oversized.name}" is larger than 4 GB. Trim it or upload a smaller export.`,
    )
  }
}

interface Ingested {
  ref: AssetRef
  stored: StoredAsset
}

async function ingestFile(projectId: string, file: File, kind: 'video' | 'audio'): Promise<Ingested> {
  const probe =
    kind === 'video'
      ? await probeVideo(file)
      : { ...(await probeAudio(file)), width: 0, height: 0, thumbnail: undefined }

  const id = nanoid(12)
  const stored: StoredAsset = {
    id,
    projectId,
    name: file.name,
    mimeType: file.type || (kind === 'video' ? 'video/mp4' : 'audio/mpeg'),
    size: file.size,
    kind,
    createdAt: Date.now(),
    blobKey: id,
    duration: probe.duration,
    width: probe.width,
    height: probe.height,
    thumbnail: probe.thumbnail,
  }

  await putAsset(stored, file)

  const ref: AssetRef = {
    id,
    kind,
    origin: 'upload',
    blobKey: id,
    width: probe.width || undefined,
    height: probe.height || undefined,
    duration: probe.duration || undefined,
  }

  return { ref, stored }
}

function summarise(assets: StoredAsset[], mode: Project['mode']): IngestSummary {
  const videos = assets.filter((asset) => asset.kind === 'video')
  const audios = assets.filter((asset) => asset.kind === 'audio')
  const voice = audios[0]
  const primary = videos[0] ?? voice

  // A voiceover sets the timeline duration. Footage-only and talking-head
  // projects use the video runtime instead, so an optional voice track never
  // stretches the project length.
  const duration =
    mode === 'voiceover'
      ? (voice?.duration ?? 0)
      : (videos.length > 0 ? videos : assets).reduce(
          (total, asset) => total + (asset.duration ?? 0),
          0,
        )

  return {
    fileCount: assets.length,
    duration,
    width: primary?.width ?? 0,
    height: primary?.height ?? 0,
    thumbnail: primary?.thumbnail,
  }
}

interface PrepareOptions {
  requireVideo: boolean
  requireAudio: boolean
}

function prepare(files: File[], options: PrepareOptions): ClassifiedFiles {
  const classified = classifyFiles(files)
  if (classified.rejected.length > 0) {
    const names = classified.rejected.map((file) => file.name).join(', ')
    throw new IngestError(
      `Unsupported file type: ${names}. Use MP4, MOV or WebM video, or MP3, WAV, M4A or OGG audio.`,
    )
  }
  if (options.requireVideo && classified.videos.length === 0) {
    throw new IngestError('Choose at least one video file (MP4, MOV or WebM).')
  }
  if (options.requireAudio && classified.audios.length === 0) {
    throw new IngestError('Voiceover projects need an audio file (MP3, WAV, M4A or OGG).')
  }
  if (classified.videos.length === 0 && classified.audios.length === 0) {
    throw new IngestError('Choose a video or audio file to continue.')
  }
  assertSize([...classified.videos, ...classified.audios])
  return classified
}

export interface CreateProjectInput {
  name: string
  mode: Project['mode']
  styleId: string
  files: File[]
}

export async function createProject(
  input: CreateProjectInput,
  onProgress: ProgressHandler = () => undefined,
): Promise<Project> {
  const classified = prepare(input.files, {
    requireVideo: input.mode === 'talking-head',
    requireAudio: input.mode === 'voiceover',
  })
  const style = styleSummary(input.styleId)
  const now = Date.now()
  const seed = classified.videos[0] ?? classified.audios[0]
  const project: Project = {
    id: nanoid(12),
    name: input.name.trim().slice(0, 80) || defaultProjectName(seed ?? new File([], 'project')),
    createdAt: now,
    updatedAt: now,
    mode: input.mode,
    styleId: style.id,
    status: 'draft',
    pipeline: emptyPipeline(),
    assets: [],
    exports: [],
  }

  await saveProject(project)
  void requestPersistentStorage()

  try {
    const ingested: Ingested[] = []
    for (const file of classified.videos) {
      onProgress(`Reading video · ${file.name}`)
      ingested.push(await ingestFile(project.id, file, 'video'))
    }
    for (const file of classified.audios) {
      onProgress(`Reading audio · ${file.name}`)
      ingested.push(await ingestFile(project.id, file, 'audio'))
    }

    const assets = ingested.map((item) => item.stored)
    project.assets = ingested.map((item) => item.ref)
    project.pipeline.ingest = { status: 'done', data: summarise(assets, project.mode) }
    project.updatedAt = Date.now()
    await saveProject(project)
    onProgress('Project ready')
    return project
  } catch (error) {
    await deleteProject(project.id).catch(() => undefined)
    throw error
  }
}

export async function addFiles(
  project: Project,
  files: File[],
  onProgress: ProgressHandler = () => undefined,
): Promise<{ project: Project; assets: StoredAsset[] }> {
  const hasVideo = project.assets.some((asset) => asset.kind === 'video')
  const hasAudio = project.assets.some((asset) => asset.kind === 'audio')
  const classified = prepare(files, {
    requireVideo: project.mode === 'talking-head' && !hasVideo,
    requireAudio: project.mode === 'voiceover' && !hasAudio,
  })
  const created: string[] = []

  try {
    const ingested: Ingested[] = []
    for (const file of classified.videos) {
      onProgress(`Reading video · ${file.name}`)
      const item = await ingestFile(project.id, file, 'video')
      created.push(item.stored.id)
      ingested.push(item)
    }
    for (const file of classified.audios) {
      onProgress(`Reading audio · ${file.name}`)
      const item = await ingestFile(project.id, file, 'audio')
      created.push(item.stored.id)
      ingested.push(item)
    }

    const assets = await listAssets(project.id)
    const nextProject: Project = {
      ...project,
      assets: [...project.assets, ...ingested.map((item) => item.ref)],
      pipeline: {
        ...project.pipeline,
        ingest: { status: 'done', data: summarise(assets, project.mode) },
      },
      updatedAt: Date.now(),
    }
    await saveProject(nextProject)
    return { project: nextProject, assets }
  } catch (error) {
    for (const id of created) await deleteAsset(id).catch(() => undefined)
    throw error
  }
}

export async function removeAsset(
  project: Project,
  assetId: string,
): Promise<{ project: Project; assets: StoredAsset[] }> {
  await deleteAsset(assetId)
  const assets = await listAssets(project.id)
  const nextProject: Project = {
    ...project,
    assets: project.assets.filter((asset) => asset.id !== assetId),
    pipeline: {
      ...project.pipeline,
      ingest:
        assets.length === 0
          ? { status: 'todo' }
          : { status: 'done', data: summarise(assets, project.mode) },
    },
    updatedAt: Date.now(),
  }
  await saveProject(nextProject)
  return { project: nextProject, assets }
}
