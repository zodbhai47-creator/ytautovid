import type { GraphicItem, MapItem, Project, VideoItem } from '@/types/timeline'
import type { ValidateData, ValidationCheck } from '@/types/generation'

function brollItems(project: Project): VideoItem[] {
  const track = project.timeline?.tracks.find((item) => item.type === 'broll')
  return track?.items ?? []
}

function graphicItems(project: Project): GraphicItem[] {
  const track = project.timeline?.tracks.find((item) => item.type === 'graphics')
  return track?.items ?? []
}

function mapItems(project: Project): MapItem[] {
  const track = project.timeline?.tracks.find((item) => item.type === 'maps')
  return track?.items ?? []
}

/** A hook overlay may begin at 0:00; tolerate float drift around the opening. */
const START_EPSILON = 0.001
const HOOK_WINDOW = 0.05

function startsAtOpen(start: number): boolean {
  return start >= -START_EPSILON && start <= HOOK_WINDOW
}

/** Enforces the Phase 4 assembly rules before a draft is marked ready. */
export async function validateTimeline(
  project: Project,
  onProgress: (label: string) => void,
): Promise<{ project: Project; data: ValidateData }> {
  onProgress('Validating the timeline')
  const timeline = project.timeline
  const checks: ValidationCheck[] = []
  const add = (id: string, label: string, ok: boolean, detail: string) =>
    checks.push({ id, label, ok, detail })

  if (!timeline) throw new Error('The timeline was not assembled.')

  add('duration', 'Timeline has a duration', timeline.duration > 0, `${timeline.duration.toFixed(2)}s`)

  const assetIds = new Set(project.assets.map((asset) => asset.id))
  const referenced = timeline.tracks.flatMap((track) =>
    track.type === 'main' || track.type === 'broll' ? track.items.map((item) => item.assetId) : [],
  )
  const missing = referenced.filter((id) => !assetIds.has(id))
  add('assets', 'Every clip points at an asset', missing.length === 0, `${referenced.length} clips`)

  const items = brollItems(project)
  const badLength = items.filter((item) => {
    const length = item.end - item.start
    return length < 1.19 || length > 6.001
  })
  add(
    'clip-length',
    'B-roll clips are 1.2–6s (5s default)',
    badLength.length === 0,
    badLength.length ? `${badLength.length} out of range` : `${items.length} clips`,
  )

  const sorted = [...items].sort((left, right) => left.start - right.start)
  const overlap = sorted.find((item, index) => index > 0 && item.start < (sorted[index - 1]?.end ?? 0) - 0.01)
  add('overlap', 'B-roll does not overlap', !overlap, overlap ? overlap.id : 'clean')

  const lastUse = new Map<string, number>()
  let repeated = ''
  for (const item of sorted) {
    const previous = lastUse.get(item.assetId)
    if (previous !== undefined && item.start - previous < 59.99) {
      repeated = item.assetId
      break
    }
    lastUse.set(item.assetId, item.start)
  }
  add('repeat', 'No clip repeats within 60s', !repeated, repeated || 'all unique in window')

  const coverage: { start: number; end: number }[] = []
  for (const track of timeline.tracks) {
    if (track.type !== 'main' && track.type !== 'broll') continue
    for (const item of track.items) {
      coverage.push({ start: Math.max(0, item.start), end: Math.min(timeline.duration, item.end) })
    }
  }
  coverage.sort((left, right) => left.start - right.start)
  let coveredTo = 0
  let firstGap = 0
  for (const span of coverage) {
    if (span.start > coveredTo + 0.02) break
    coveredTo = Math.max(coveredTo, span.end)
  }
  if (coveredTo < timeline.duration - 0.02) firstGap = coveredTo
  add(
    'coverage',
    'Every millisecond has footage',
    coveredTo >= timeline.duration - 0.02,
    coveredTo >= timeline.duration - 0.02 ? 'full coverage' : `gap at ${firstGap.toFixed(2)}s`,
  )

  const words = timeline.captions.groups.every(
    (group) => group.wordIdx[0] >= 0 && group.wordIdx[1] < timeline.words.length,
  )
  add('captions', 'Caption groups match words', words, `${timeline.captions.groups.length} groups`)

  const graphics = graphicItems(project)
  const maps = mapItems(project)
  const opening = [...sorted, ...graphics, ...maps].find((item) => startsAtOpen(item.start))
  add(
    'opening',
    'Hook visual starts at 0:00',
    Boolean(opening),
    opening ? opening.id : 'no verified shot at the open',
  )

  const badGraphics = graphics.filter(
    (item) =>
      item.end - item.start < 1.2 ||
      item.start < -START_EPSILON ||
      item.end > timeline.duration + 0.01 ||
      item.box.x < 0 ||
      item.box.y < 0 ||
      item.box.x + item.box.w > 1.001 ||
      item.box.y + item.box.h > 1.001,
  )
  add(
    'graphics',
    'Graphics fit the frame and timeline',
    badGraphics.length === 0,
    `${graphics.length} overlays`,
  )

  const badMaps = maps.filter(
    (item) => item.start < -START_EPSILON || item.start >= item.end || item.end > timeline.duration + 0.01,
  )
  add('maps', 'Map scenes fit the timeline', badMaps.length === 0, `${maps.length} scenes`)

  const critical = checks
  const ok = critical.every((check) => check.ok)
  onProgress(ok ? 'Validation passed' : 'Validation found problems')

  if (!ok) {
    const failed = critical.filter((check) => !check.ok).map((check) => check.label)
    throw new Error(`Timeline validation failed: ${failed.join(', ')}.`)
  }

  return {
    project: { ...project, updatedAt: Date.now() },
    data: { ok, checks },
  }
}
