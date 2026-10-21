import { nanoid } from 'nanoid'
import type { AssetRef, Aspect, Timeline, Track, VideoItem } from '@/types/timeline'
import type {
  AssembleData,
  BeatPlan,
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
import { buildSfx } from '@/lib/pipeline/sfx'
import { styleMotion, styleTransition } from '@/lib/pipeline/styleMotions'
import type { StyleConfig } from '@/lib/styleConfig'

const LIMITS = { min: 1.2, normalMax: 5, heroMax: 6, repeatWindow: 60 }
const VERIFY_THRESHOLD = 0.75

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

function mainTrack(project: Project, cuts: CutsData, style: StyleConfig): Track {
  const source = project.assets.find((asset) => asset.kind === 'video' && asset.origin === 'upload')
  const items: VideoItem[] = []
  if (!source) return { id: 'main', type: 'main', items }

  const sourceDuration = source.duration ?? Number.POSITIVE_INFINITY
  let cursor = 0
  for (const [index, segment] of cuts.segments.entries()) {
    const srcIn = Math.min(segment.start, Math.max(0, sourceDuration - 0.2))
    const length = Math.min(segment.end - segment.start, sourceDuration - srcIn)
    if (!(length > 0.1)) break
    const camera = styleMotion(style, index)
    items.push({
      id: `main-${index + 1}`,
      assetId: source.id,
      start: cursor,
      end: cursor + length,
      srcIn,
      speed: 1,
      volume: 0,
      transform: { x: 0.5, y: 0.5, scale: 1, rotation: 0 },
      motion: camera.motion,
      transitionIn: styleTransition(style, index),
    })
    cursor += length
  }
  return { id: 'main', type: 'main', items }
}

function normalizeScore(score: number): number {
  if (!Number.isFinite(score)) return 0
  return Math.max(0, Math.min(1, score > 1 ? score / 10 : score))
}

function isPublicDomain(candidate: FootageCandidate): boolean {
  return /public domain|cc0|pdm|no known copyright|no known restrictions/i.test(candidate.license)
}

interface RankedCandidate {
  candidate: FootageCandidate
  score: number
  verified: boolean
}

interface CoverageWindow {
  start: number
  end: number
  beat: BeatPlan | null
}

function fallbackAsset(index: number): AssetRef {
  const variants = ['aurora', 'ember', 'tide']
  const name = variants[index % variants.length]!
  return {
    id: `fallback-broll-${nanoid(8)}`,
    kind: 'image',
    origin: 'bundled',
    url: `/fallback/${name}.svg`,
    width: 1920,
    height: 1080,
    duration: 8,
  }
}

function mergeIntervals(intervals: { start: number; end: number }[]): { start: number; end: number }[] {
  const sorted = [...intervals].sort((left, right) => left.start - right.start)
  const merged: { start: number; end: number }[] = []
  for (const interval of sorted) {
    const last = merged[merged.length - 1]
    if (last && interval.start <= last.end + 0.001) {
      last.end = Math.max(last.end, interval.end)
    } else {
      merged.push({ ...interval })
    }
  }
  return merged
}

function nearestBeat(plan: DirectorPlan, time: number): BeatPlan | null {
  let nearest: BeatPlan | null = null
  let distance = Number.POSITIVE_INFINITY
  for (const beat of plan.beats) {
    if (time >= beat.start && time <= beat.end) return beat
    const next = Math.min(Math.abs(time - beat.start), Math.abs(time - beat.end))
    if (next < distance) {
      nearest = beat
      distance = next
    }
  }
  return nearest
}

function complementGaps(
  intervals: { start: number; end: number }[],
  duration: number,
): { start: number; end: number }[] {
  const merged = mergeIntervals(
    intervals
      .map((item) => ({ start: Math.max(0, item.start), end: Math.min(duration, item.end) }))
      .filter((item) => item.end - item.start > 0.01),
  )
  const gaps: { start: number; end: number }[] = []
  let cursor = 0
  for (const interval of merged) {
    if (interval.start - cursor > 0.01) gaps.push({ start: cursor, end: interval.start })
    cursor = Math.max(cursor, interval.end)
  }
  if (duration - cursor > 0.01) gaps.push({ start: cursor, end: duration })
  return gaps
}

function mainGaps(main: Track, duration: number): { start: number; end: number }[] {
  return complementGaps(
    main.items.map((item) => ({ start: item.start, end: item.end })),
    duration,
  )
}

/**
 * Voiceover mode fills the whole runtime with B-roll. Talking-head mode cuts
 * away for a share of every beat, while any hole in the main camera is also
 * filled so no playhead position can show an empty canvas.
 */
function coverageWindows(
  project: Project,
  plan: DirectorPlan,
  main: Track,
  duration: number,
  style: StyleConfig,
): CoverageWindow[] {
  const windows: CoverageWindow[] = []
  const beats: { start: number; end: number }[] = []
  const fullCoverage = project.mode === 'voiceover' || main.items.length === 0
  for (const beat of plan.beats) {
    const start = Math.max(0, Math.min(duration, beat.start))
    const end = Math.max(start, Math.min(duration, beat.end))
    if (end - start < 0.05) continue
    beats.push({ start, end })
    if (fullCoverage) {
      windows.push({ start, end, beat })
    } else {
      const density = Math.max(0.35, Math.min(1, style.pacing.brollDensity || 0.58))
      const cover = Math.max(LIMITS.min, (end - start) * density)
      windows.push({ start, end: Math.min(end, start + cover), beat })
    }
  }

  if (fullCoverage) {
    for (const gap of complementGaps(beats, duration)) {
      windows.push({ ...gap, beat: nearestBeat(plan, gap.start) })
    }
  } else {
    for (const gap of mainGaps(main, duration)) {
      windows.push({ ...gap, beat: nearestBeat(plan, gap.start) })
    }
  }
  if (windows.length === 0) windows.push({ start: 0, end: duration, beat: plan.beats[0] ?? null })
  return windows
}

function resolveWindows(windows: CoverageWindow[], duration: number): CoverageWindow[] {
  const sorted = [...windows].sort((left, right) => left.start - right.start)
  const resolved: CoverageWindow[] = []
  let previousEnd = 0
  for (const window of sorted) {
    let start = Math.max(0, Math.min(duration, window.start))
    let end = Math.max(start, Math.min(duration, window.end))
    if (start < previousEnd) start = previousEnd
    if (end - start < 0.25) continue
    if (end - start < LIMITS.min) end = Math.min(duration, start + LIMITS.min)
    resolved.push({ start, end, beat: window.beat })
    previousEnd = end
  }
  return resolved
}

function chunksFor(window: CoverageWindow, hero: boolean): { start: number; end: number }[] {
  const total = window.end - window.start
  if (!(total > 0)) return []
  const max = hero ? LIMITS.heroMax : LIMITS.normalMax
  let count = Math.max(1, Math.ceil(total / max))
  while (count > 1 && total / count < LIMITS.min) count -= 1
  const length = total / count
  return Array.from({ length: count }, (_, index) => ({
    start: window.start + length * index,
    end: index === count - 1 ? window.end : window.start + length * (index + 1),
  }))
}

function canFill(candidate: FootageCandidate, length: number): boolean {
  if (candidate.kind === 'image') return true
  const duration = candidate.duration ?? 0
  if (duration < LIMITS.min) return false
  return (duration * 0.8) / Math.max(0.01, length) >= 0.35
}

function sourcePlan(candidate: FootageCandidate, length: number): { srcIn: number; speed: number } {
  if (candidate.kind === 'image') return { srcIn: 0, speed: 1 }
  const duration = candidate.duration ?? length
  const usable = Math.max(0, duration * 0.8)
  const speed = Math.max(0.35, Math.min(1, usable / Math.max(0.01, length)))
  const consumed = Math.min(usable, length * speed)
  const min = duration * 0.1
  const max = Math.max(min, duration * 0.9 - consumed)
  const srcIn = min + Math.random() * Math.max(0, max - min)
  return { srcIn, speed }
}

function brollTrack(
  project: Project,
  plan: DirectorPlan,
  search: SearchData,
  verify: VerifyData,
  style: StyleConfig,
  duration: number,
  main: Track,
): { track: Track; assets: AssetRef[]; clips: number; verified: number } {
  const candidateMap = new Map<string, FootageCandidate>()
  for (const beat of search.beats) {
    for (const candidate of beat.candidates) candidateMap.set(candidate.id, candidate)
  }

  const scoreMap = new Map<string, Map<string, number>>()
  const bestScore = new Map<string, number>()
  for (const beat of verify.beats) {
    const scores = new Map<string, number>()
    for (const entry of beat.scores) {
      const score = normalizeScore(entry.score)
      scores.set(entry.candidateId, score)
      bestScore.set(entry.candidateId, Math.max(bestScore.get(entry.candidateId) ?? 0, score))
    }
    scoreMap.set(beat.beatId, scores)
  }

  const beatSearches = new Map(search.beats.map((beat) => [beat.beatId, beat]))
  const rankedByBeat = new Map<string, RankedCandidate[]>()
  for (const beat of plan.beats) {
    const found = beatSearches.get(beat.id)
    const scores = scoreMap.get(beat.id) ?? new Map<string, number>()
    const historical = beat.era === 'history' || beat.era === 'old'
    const ranked = (found?.candidates ?? [])
      .map((candidate) => {
        const score = normalizeScore(scores.get(candidate.id) ?? 0)
        return { candidate, score, verified: score >= VERIFY_THRESHOLD }
      })
      .sort((left, right) => {
        if (Math.abs(right.score - left.score) > 0.0001) return right.score - left.score
        if (historical) {
          const domain = Number(isPublicDomain(right.candidate)) - Number(isPublicDomain(left.candidate))
          if (domain !== 0) return domain
        }
        if (left.candidate.kind !== right.candidate.kind) return left.candidate.kind === 'video' ? -1 : 1
        return 0
      })
    rankedByBeat.set(beat.id, ranked)
  }

  const globalRanked: RankedCandidate[] = [...candidateMap.values()]
    .map((candidate) => {
      const score = bestScore.get(candidate.id) ?? 0
      return { candidate, score, verified: score >= VERIFY_THRESHOLD }
    })
    .sort((left, right) => right.score - left.score)

  const assets: AssetRef[] = []
  const assetIds = new Map<string, string>()
  const lastUsed = new Map<string, number>()
  const items: VideoItem[] = []
  let verifiedCount = 0

  const ensureAsset = (candidate: FootageCandidate): string => {
    const existing = assetIds.get(candidate.id)
    if (existing) return existing
    const ref = stockRef(candidate)
    assets.push(ref)
    assetIds.set(candidate.id, ref.id)
    return ref.id
  }

  const ensureFallback = (index: number): string => {
    const ref = fallbackAsset(index)
    assets.push(ref)
    return ref.id
  }

  const windows = resolveWindows(coverageWindows(project, plan, main, duration, style), duration)
  const needsFullCoverage = project.mode === 'voiceover' || main.items.length === 0
  if (needsFullCoverage && windows.length > 0) {
    // With no main camera underneath, close every gap by extending the
    // neighboring shot instead of shipping a black frame.
    windows[0]!.start = 0
    for (let index = 1; index < windows.length; index += 1) {
      const previous = windows[index - 1]!
      const current = windows[index]!
      if (current.start > previous.end + 0.001) previous.end = current.start
    }
    windows[windows.length - 1]!.end = duration
  }

  // A short tail would trip the minimum-length validator. Fold it into the
  // previous shot; coverage and the frame hold still make it invisible.
  while (windows.length > 1) {
    const last = windows[windows.length - 1]!
    if (last.end - last.start >= LIMITS.min) break
    const index = windows.length - 1
    windows[index - 1]!.end = last.end
    windows.pop()
  }
  let fallbackIndex = 0

  for (const window of windows) {
    const beat = window.beat ?? nearestBeat(plan, window.start)
    const hero = Boolean(beat?.important || beat?.era === 'history' || beat?.era === 'old')
    const local = beat ? rankedByBeat.get(beat.id) ?? [] : []
    const localIds = new Set(local.map((entry) => entry.candidate.id))
    const historical = beat?.era === 'history' || beat?.era === 'old'
    const pool = [
      ...local,
      ...globalRanked.filter((entry) => !localIds.has(entry.candidate.id)),
    ].sort((left, right) => {
      if (Math.abs(right.score - left.score) > 0.0001) return right.score - left.score
      if (historical) {
        const domain = Number(isPublicDomain(right.candidate)) - Number(isPublicDomain(left.candidate))
        if (domain !== 0) return domain
      }
      if (localIds.has(left.candidate.id) !== localIds.has(right.candidate.id)) {
        return localIds.has(left.candidate.id) ? -1 : 1
      }
      return 0
    })

    for (const chunk of chunksFor(window, hero)) {
      const desired = chunk.end - chunk.start
      if (desired < 0.25) continue

      const picked =
        pool.find((entry) => {
          const previous = lastUsed.get(entry.candidate.id)
          if (previous !== undefined && chunk.start - previous < LIMITS.repeatWindow) return false
          return canFill(entry.candidate, desired)
        }) ?? null

      const camera = styleMotion(style, items.length + 10, picked ? picked.candidate.kind === 'image' : true)
      if (!picked) {
        const fallback = ensureFallback(fallbackIndex)
        items.push({
          id: `broll-${items.length + 1}`,
          assetId: fallback,
          start: chunk.start,
          end: chunk.end,
          srcIn: 0,
          speed: 1,
          volume: 0,
          transform: { x: 0.5, y: 0.5, scale: 1, rotation: 0 },
          motion: camera.motion,
          kenBurns: camera.kenBurns,
          transitionIn: { kind: 'cut', dur: 0 },
          beatId: beat?.id,
          confidence: 'low',
          verifyScore: 0,
        })
        fallbackIndex += 1
        continue
      }

      const source = sourcePlan(picked.candidate, desired)
      items.push({
        id: `broll-${items.length + 1}`,
        assetId: ensureAsset(picked.candidate),
        start: chunk.start,
        end: chunk.end,
        srcIn: source.srcIn,
        speed: source.speed,
        volume: 0,
        transform: { x: 0.5, y: 0.5, scale: 1, rotation: 0 },
        motion: camera.motion,
        kenBurns: picked.candidate.kind === 'image' ? camera.kenBurns : undefined,
        transitionIn: { kind: 'cut', dur: 0 },
        beatId: beat?.id,
        confidence: picked.verified ? 'high' : 'low',
        verifyScore: Number(picked.score.toFixed(2)),
      })
      lastUsed.set(picked.candidate.id, chunk.start)
      if (picked.verified) verifiedCount += 1
    }
  }

  return {
    track: { id: 'broll', type: 'broll', items: items.sort((left, right) => left.start - right.start) },
    assets,
    clips: items.length,
    verified: verifiedCount,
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
  const main = mainTrack(project, cuts, style)
  const broll = brollTrack(project, plan, search, verify, style, cuts.duration, main)
  const captions = buildCaptions(cuts.words, style.caption)
  const graphics = buildGraphicsTrack(plan, style, cuts.duration)
  const maps = await buildMapsTrack(plan, style, cuts.duration, captions.groups)
  const sfx = buildSfx(broll.track, style, cuts.duration)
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
      sfx: sfx.cues,
      normalizeLufs: -16,
    },
    look: style.look,
    words: cuts.words,
  }

  const existing = project.assets.filter(
    (asset) => asset.origin !== 'stock' && !asset.id.startsWith('sfx-') && !asset.id.startsWith('fallback-broll-'),
  )
  const assets = [...existing, ...broll.assets, ...sfx.assets]
  const nextProject: Project = {
    ...project,
    assets,
    timeline,
    status: 'ready',
    updatedAt: Date.now(),
  }

  onProgress(
    `${broll.clips} clips (${broll.verified} verified) · ${captions.groups.length} captions · ${graphics?.items.length ?? 0} graphics · ${maps?.items.length ?? 0} maps · ${sfx.cues.length} sfx`,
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
