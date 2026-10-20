import type { Timeline } from '@/types/timeline'
import { itemsOf } from '@/lib/editor/timelineOps'

/** Every meaningful edit point: playhead, clip edges, caption edges and words. */
export function collectSnapTargets(timeline: Timeline, playhead: number, exclude: Set<string>): number[] {
  const values = new Set<number>([0, playhead, timeline.duration])
  for (const track of timeline.tracks) {
    for (const item of itemsOf(track)) {
      if (exclude.has(item.id)) continue
      values.add(item.start)
      values.add(item.end)
    }
  }
  for (const group of timeline.captions.groups) {
    values.add(group.start)
    values.add(group.end)
  }
  for (const word of timeline.words) values.add(word.start)
  return [...values].sort((left, right) => left - right)
}

export function nearestSnap(value: number, targets: number[], threshold: number): number | null {
  let best: number | null = null
  let distance = threshold
  for (const target of targets) {
    const delta = Math.abs(target - value)
    if (delta <= distance) {
      distance = delta
      best = target
    }
  }
  return best
}

export interface RangeSnap {
  delta: number
  target: number
}

/** Snaps whichever edge of a moving clip is closest to an edit point. */
export function snapRange(
  start: number,
  end: number,
  targets: number[],
  threshold: number,
): RangeSnap | null {
  let best: RangeSnap | null = null
  let distance = threshold
  for (const target of targets) {
    const startDelta = target - start
    if (Math.abs(startDelta) <= distance) {
      distance = Math.abs(startDelta)
      best = { delta: startDelta, target }
    }
    const endDelta = target - end
    if (Math.abs(endDelta) <= distance) {
      distance = Math.abs(endDelta)
      best = { delta: endDelta, target }
    }
  }
  return best
}
