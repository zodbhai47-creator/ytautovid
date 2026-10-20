import { nanoid } from 'nanoid'
import type { AssetRef, Aspect, Timeline, Track, VideoItem } from '@/types/timeline'
import type {
  AssembleData,
  CandidateScore,
  CutsData,
  DirectorPlan,
  FootageCandidate,
  SearchData,
  VerifyData,
} from '@/types/generation'
import type { Project } from '@/types/timeline'
import { buildCaptions } from '@/lib/captions'
import { buildGraphicsTrack } from '@/lib/pipeline/assembleGraphics'
import { buildMapsTrack } from '@/lib/pipeline/assembleMaps'
import type { StyleConfig } from '@/lib/styleConfig'

const LIMITS = { min: 1.2, max: 5.5, repeatWindow: 60 }

function dimensions(aspect: Aspect): { width: number; height: number } {
  if (aspect === '9:16') return { width: 1080, height: 1920 }
  if (aspect === '1:1') return { width: 1080, height: 1080 }
  if (aspect === '4:5') return { width: 1080, height: 1350 }
  return { width: 1920, height: 1080 }
}

function stockRef(candidate: FootageCandidate): AssetRef {
  return {
    id: nanoid(12),
    kind: candidate.kind,
    origin: 'stock',
    url: candidate.url,
    posterUrl: candidate.thumbUrl,
    width: candidate.width || undefined,
    height: candidate.height || undefined,
    duration: candidate.duration,
    credit: {
      source: candidate.source,
      title: candidate.title,
      author: candidate.author,
      license: candidate.license,
      licenseUrl: candidate.licenseUrl,
      pageUrl: candidate.pageUrl,
    },
  }
}

function mainTrack(project: Project, cuts: CutsData): Track {
  const source = project.assets.find((asset) => asset.kind === 'video' && asset.origin === 'upload')
  const items: VideoItem[] = []
  if (!source) return { id: 'main', type: 'main', items }

  const sourceDuration = source.duration ?? Number.POSITIVE_INFINITY
  let cursor = 0
  for (const [index, segment] of cuts.segments.entries()) {
    const srcIn = Math.min(segment.start, Math.max(0, sourceDuration - 0.2))
    const length = Math.min(segment.end - segment.start, sourceDuration - srcIn)
    if (!(length > 0.1)) break
    items.push({
      id: `main-${index + 1}`,
      assetId: source.id,
      start: cursor,
      end: cursor + length,
      srcIn,
      speed: 1,
      volume: 0,
      transform: { x: 0.5, y: 0.5, scale: 1, rotation: 0 },
      motion: [{ kind: 'zoom', from: 1, to: 1.025, ease: 'linear' }],
      transitionIn: { kind: 'cut', dur: 0 },
    })
    cursor += length
  }
  return { id: 'main', type: 'main', items }
}

function brollTrack(
  plan: DirectorPlan,
  search: SearchData,
  verify: VerifyData,
  style: StyleConfig,
): { track: Track; assets: AssetRef[]; clips: number } {
  const candidateMap = new Map<string, FootageCandidate>()
  for (const beat of search.beats) {
    for (const candidate of beat.candidates) candidateMap.set(candidate.id, candidate)
  }
  const scoreMap = new Map<string, CandidateScore[]>(verify.beats.map((beat) => [beat.beatId, beat.scores]))
  const assets: AssetRef[] = []
  const assetIds = new Map<string, string>()
  const lastUsed = new Map<string, number>()
  const items: VideoItem[] = []

  const ensureAsset = (candidate: FootageCandidate): string => {
    const existing = assetIds.get(candidate.id)
    if (existing) return existing
    const ref = stockRef(candidate)
    assets.push(ref)
    assetIds.set(candidate.id, ref.id)
    return ref.id
  }

  for (const beat of plan.beats) {
    const scores = [...(scoreMap.get(beat.id) ?? [])].sort((left, right) => right.score - left.score)
    const ranked = scores
      .filter((score) => score.score >= 6)
      .map((score) => candidateMap.get(score.candidateId))
      .filter((candidate): candidate is FootageCandidate => Boolean(candidate))
    if (ranked.length === 0) continue

    const total = beat.end - beat.start
    if (total < LIMITS.min) continue
    const chunks = Math.max(1, Math.ceil(total / Math.min(style.pacing.maxBroll, LIMITS.max)))
    const chunkLength = total / chunks
    let cursor = beat.start
    let used = false

    for (let chunk = 0; chunk < chunks; chunk += 1) {
      const desired = Math.min(chunkLength, LIMITS.max)
      const candidate = ranked.find((item) => {
        const previous = lastUsed.get(item.id)
        if (previous !== undefined && cursor - previous < LIMITS.repeatWindow) return false
        if (item.kind === 'video' && (item.duration ?? 0) < LIMITS.min) return false
        return true
      })
      if (!candidate) {
        cursor += desired
        continue
      }

      const isImage = candidate.kind === 'image'
      const srcIn = isImage ? 0 : Math.min(0.4, (candidate.duration ?? desired) * 0.05)
      const available = isImage ? desired : Math.max(0, (candidate.duration ?? desired) - srcIn)
      const length = Math.min(desired, available, LIMITS.max)
      if (length < LIMITS.min) {
        cursor += desired
        continue
      }

      items.push({
        id: `broll-${items.length + 1}`,
        assetId: ensureAsset(candidate),
        start: cursor,
        end: cursor + length,
        srcIn,
        speed: 1,
        volume: 0,
        transform: { x: 0.5, y: 0.5, scale: 1, rotation: 0 },
        motion: isImage ? [] : [{ kind: 'zoom', from: 1.02, to: 1.08, ease: 'easeOutCubic' }],
        kenBurns: isImage
          ? {
              from: { x: 0, y: 0, w: 1, h: 1 },
              to: { x: 0.055, y: 0.045, w: 0.89, h: 0.9 },
            }
          : undefined,
        transitionIn: { kind: 'cut', dur: 0 },
        beatId: beat.id,
      })
      lastUsed.set(candidate.id, cursor)
      cursor += length
      used = true
    }

    if (!used) continue
  }

  return {
    track: { id: 'broll', type: 'broll', items: items.sort((left, right) => left.start - right.start) },
    assets,
    clips: items.length,
  }
}

/** Assembles the HyperMotion timeline JSON from the verified plan. */
export async function assembleTimeline(
  project: Project,
  cuts: CutsData,
  plan: DirectorPlan,
  search: SearchData,
  verify: VerifyData,
  style: StyleConfig,
  onProgress: (label: string) => void,
): Promise<{ project: Project; data: AssembleData }> {
  onProgress('Assembling the HyperMotion timeline')
  const { width, height } = dimensions(style.aspect)
  const main = mainTrack(project, cuts)
  const broll = brollTrack(plan, search, verify, style)
  const captions = buildCaptions(cuts.words, style.caption)
  const graphics = buildGraphicsTrack(plan, style, cuts.duration)
  const maps = buildMapsTrack(plan, style, cuts.duration)
  const tracks: Track[] = [main, broll.track]
  if (maps) tracks.push(maps)
  if (graphics) tracks.push(graphics)

  const timeline: Timeline = {
    version: 1,
    fps: 30,
    width,
    height,
    aspect: style.aspect,
    duration: cuts.duration,
    tracks,
    captions,
    audio: {
      voice: { assetId: cuts.cutAssetId, gainDb: 0 },
      sfx: [],
      normalizeLufs: -16,
    },
    look: style.look,
    words: cuts.words,
  }

  const assets = [...project.assets.filter((asset) => asset.origin !== 'stock'), ...broll.assets]
  const nextProject: Project = {
    ...project,
    assets,
    timeline,
    status: 'ready',
    updatedAt: Date.now(),
  }

  onProgress(
    `${broll.clips} clips · ${captions.groups.length} captions · ${graphics?.items.length ?? 0} graphics · ${maps?.items.length ?? 0} maps`,
  )
  return {
    project: nextProject,
    data: {
      duration: timeline.duration,
      beats: plan.beats.length,
      brollClips: broll.track.items.length,
      captions: captions.groups.length,
      credits: broll.assets.length,
      graphics: graphics?.items.length ?? 0,
      maps: maps?.items.length ?? 0,
    },
  }
}
