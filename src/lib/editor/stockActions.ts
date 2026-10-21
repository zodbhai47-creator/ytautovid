import { nanoid } from 'nanoid'
import type { AssetRef, Project, Timeline, Track, VideoItem } from '@/types/timeline'
import type { BeatPlan, FootageCandidate, SearchData } from '@/types/generation'
import { readDirector } from '@/lib/pipeline/read'
import { searchPlan } from '@/lib/pipeline/search'
import { verifyPlan } from '@/lib/pipeline/verify'
import { findTrack, itemsOf } from '@/lib/editor/timelineOps'

export function beatForClip(project: Project, clip: VideoItem): BeatPlan | null {
  if (!clip.beatId) return null
  return readDirector(project)?.plan.beats.find((beat) => beat.id === clip.beatId) ?? null
}

export function candidateAsset(candidate: FootageCandidate): AssetRef {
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

function cloneProject(project: Project): Project {
  return structuredClone(project)
}

function ensureTrack(timeline: Timeline, type: 'broll'): Track {
  const existing = findTrack(timeline, type)
  if (existing) return existing
  const track: Track = { id: type, type, items: [] }
  timeline.tracks.push(track)
  return track
}

function ensureAsset(project: Project, candidate: FootageCandidate): string {
  const match = project.assets.find(
    (asset) => asset.origin === 'stock' && (asset.url === candidate.url || asset.credit?.pageUrl === candidate.pageUrl),
  )
  if (match) return match.id
  const asset = candidateAsset(candidate)
  project.assets.push(asset)
  return asset.id
}

/** Replaces a B-roll clip's source while preserving its position, motion and beat link. */
export function replaceClipSource(project: Project, clipId: string, candidate: FootageCandidate): Project {
  const next = cloneProject(project)
  if (!next.timeline) return next
  const track = findTrack(next.timeline, 'broll')
  if (!track) return next
  const item = itemsOf(track).find((entry): entry is VideoItem => entry.id === clipId && 'assetId' in entry)
  if (!item) return next
  const assetId = ensureAsset(next, candidate)
  const length = item.end - item.start
  const srcIn = candidate.kind === 'video' ? Math.min(0.4, (candidate.duration ?? length) * 0.05) : 0
  const available = candidate.kind === 'video' ? Math.max(0.2, (candidate.duration ?? length) - srcIn) : length
  item.assetId = assetId
  item.srcIn = srcIn
  item.end = item.start + Math.min(length, available)
  if (candidate.kind === 'video') item.kenBurns = undefined
  next.updatedAt = Date.now()
  return next
}

/** Adds a stock pick at the playhead as a new B-roll clip. */
export function addCandidate(project: Project, candidate: FootageCandidate, at: number): Project {
  const next = cloneProject(project)
  if (!next.timeline) return next
  const track = ensureTrack(next.timeline, 'broll')
  const assetId = ensureAsset(next, candidate)
  const length = candidate.kind === 'video' ? Math.min(4, candidate.duration ?? 4) : 3.5
  const item: VideoItem = {
    id: `broll-${nanoid(7)}`,
    assetId,
    start: Math.max(0, at),
    end: Math.max(0, at) + Math.max(0.5, length),
    srcIn: candidate.kind === 'video' ? 0.3 : 0,
    speed: 1,
    volume: 0,
    transform: { x: 0.5, y: 0.5, scale: 1, rotation: 0 },
    motion: candidate.kind === 'image' ? [] : [{ kind: 'zoom', from: 1.02, to: 1.08, ease: 'easeOutCubic' }],
    kenBurns:
      candidate.kind === 'image'
        ? { from: { x: 0, y: 0, w: 1, h: 1 }, to: { x: 0.055, y: 0.045, w: 0.89, h: 0.9 } }
        : undefined,
    transitionIn: { kind: 'cut', dur: 0 },
  }
  itemsOf(track).push(item)
  next.timeline.duration = Math.max(next.timeline.duration, item.end)
  next.updatedAt = Date.now()
  return next
}

export async function searchStock(
  project: Project,
  queries: [string, string, string],
  onProgress: (label: string) => void,
): Promise<{ candidates: FootageCandidate[]; search: SearchData }> {
  if (!project.timeline) throw new Error('This project has no timeline yet.')
  const beat: BeatPlan = {
    id: 'editor-repick',
    start: 0,
    end: project.timeline.duration,
    narration: queries.join(' '),
    queries,
    visual: 'manual stock search',
  }
  const result = await searchPlan(project, [beat], project.timeline.aspect, onProgress)
  return {
    candidates: result.data.beats[0]?.candidates ?? [],
    search: result.data,
  }
}

/** Runs search + vision verification for one beat and returns the replacement project. */
export async function repickClip(
  project: Project,
  clip: VideoItem,
  onProgress: (label: string) => void,
): Promise<Project> {
  const beat = beatForClip(project, clip)
  if (!beat) throw new Error('This clip has no original beat to re-pick. Use Replace instead.')
  const plan = { title: 'Re-pick', summary: '', hook: '', beats: [beat] }
  const search = await searchPlan(project, [beat], project.timeline?.aspect ?? '16:9', onProgress)
  onProgress('Vision-checking the new candidates')
  const verified = await verifyPlan(search.project, plan, search.data, onProgress)
  const beatSearch = search.data.beats[0]
  const result = verified.data.beats[0]
  const winnerId = result?.winnerId ?? result?.fallbackId
  const candidate = beatSearch?.candidates.find((entry) => entry.id === winnerId)
  if (!candidate) {
    throw new Error('Vision could not score a replacement. Use Replace to choose manually.')
  }
  return replaceClipSource(verified.project, clip.id, candidate)
}
