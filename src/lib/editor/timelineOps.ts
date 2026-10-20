import { nanoid } from 'nanoid'
import type { GraphicItem, MapItem, Timeline, Track, VideoItem } from '@/types/timeline'

export type VisualItem = VideoItem | GraphicItem | MapItem
export type VisualTrackType = Track['type']

export interface ItemRef {
  track: Track
  item: VisualItem
}

export interface ClipboardEntry {
  trackType: VisualTrackType
  item: VisualItem
  offset: number
}

export interface ItemEdit {
  id: string
  start: number
  end: number
  srcIn?: number
  trackType?: VisualTrackType
}

/** Turns the Track union into a writable visual-item array without losing type safety. */
export function itemsOf(track: Track): VisualItem[] {
  return track.items as VisualItem[]
}

export function isVideoItem(item: VisualItem): item is VideoItem {
  return 'assetId' in item
}

export function compatibleTracks(from: VisualTrackType, to: VisualTrackType): boolean {
  if (from === to) return true
  return (from === 'main' && to === 'broll') || (from === 'broll' && to === 'main')
}

export function findTrack(timeline: Timeline, type: VisualTrackType): Track | undefined {
  return timeline.tracks.find((track) => track.type === type)
}

export function findItem(timeline: Timeline, id: string): ItemRef | null {
  for (const track of timeline.tracks) {
    const item = itemsOf(track).find((entry) => entry.id === id)
    if (item) return { track, item }
  }
  return null
}

export function isTrackLocked(timeline: Timeline, type: VisualTrackType): boolean {
  return Boolean(timeline.trackState?.[type]?.locked)
}

export function normalizeTimeline(timeline: Timeline): void {
  for (const track of timeline.tracks) {
    itemsOf(track).sort((left, right) => left.start - right.start)
  }
  let end = timeline.duration
  for (const track of timeline.tracks) {
    for (const item of itemsOf(track)) end = Math.max(end, item.end)
  }
  for (const group of timeline.captions.groups) end = Math.max(end, group.end)
  for (const cue of timeline.audio.sfx) end = Math.max(end, cue.at + 0.25)
  timeline.duration = Math.max(0.1, end)
}

/** Applies drag/trim results, including a single clip moving between main and B-roll. */
export function applyItemEdits(timeline: Timeline, edits: ItemEdit[]): void {
  for (const edit of edits) {
    const ref = findItem(timeline, edit.id)
    if (!ref) continue
    if (isTrackLocked(timeline, ref.track.type)) continue

    if (edit.trackType && edit.trackType !== ref.track.type) {
      if (!compatibleTracks(ref.track.type, edit.trackType)) continue
      const target = findTrack(timeline, edit.trackType)
      if (!target || isTrackLocked(timeline, target.type)) continue
      ref.track.items = itemsOf(ref.track).filter((item) => item.id !== edit.id) as Track['items']
      itemsOf(target).push(ref.item)
      ref.track = target
    }

    const start = Math.max(0, Math.min(edit.start, edit.end - 0.05))
    const end = Math.max(start + 0.05, edit.end)
    ref.item.start = start
    ref.item.end = end
    if (isVideoItem(ref.item) && typeof edit.srcIn === 'number' && Number.isFinite(edit.srcIn)) {
      ref.item.srcIn = Math.max(0, edit.srcIn)
    }
  }
  normalizeTimeline(timeline)
}

/** Splits selected clips, or every clip under the playhead when nothing is selected. */
export function splitAtPlayhead(timeline: Timeline, selected: string[], time: number): number {
  const selectedIds = new Set(selected)
  let count = 0

  for (const track of timeline.tracks) {
    if (isTrackLocked(timeline, track.type)) continue
    const additions: VisualItem[] = []
    for (const item of itemsOf(track)) {
      if (selectedIds.size > 0 && !selectedIds.has(item.id)) continue
      if (time <= item.start + 0.12 || time >= item.end - 0.12) continue

      const right = structuredClone(item)
      right.id = nanoid(10)
      right.start = time
      if (isVideoItem(right) && isVideoItem(item)) {
        right.srcIn = item.srcIn + (time - item.start) * item.speed
        right.transitionIn = { kind: 'cut', dur: 0 }
        item.transitionOut = undefined
      }
      item.end = time
      additions.push(right)
    }
    if (additions.length > 0) {
      track.items = itemsOf(track).concat(additions).sort((left, right) => left.start - right.start) as Track['items']
      count += additions.length
    }
  }
  normalizeTimeline(timeline)
  return count
}

export function deleteItems(timeline: Timeline, ids: string[], ripple: boolean): number {
  const selected = new Set(ids)
  let count = 0
  for (const track of timeline.tracks) {
    if (isTrackLocked(timeline, track.type)) continue
    const items = itemsOf(track)
    const removed = items.filter((item) => selected.has(item.id))
    if (removed.length === 0) continue
    let remaining = items.filter((item) => !selected.has(item.id))
    if (ripple) {
      remaining = remaining.map((item) => {
        const shift = removed.reduce(
          (total, range) => (range.end <= item.start + 1e-6 ? total + range.end - range.start : total),
          0,
        )
        return { ...item, start: Math.max(0, item.start - shift), end: Math.max(0.05, item.end - shift) }
      })
    }
    track.items = remaining as Track['items']
    count += removed.length
  }
  normalizeTimeline(timeline)
  return count
}

export function duplicateItems(timeline: Timeline, ids: string[]): number {
  const refs: ItemRef[] = []
  for (const id of ids) {
    const ref = findItem(timeline, id)
    if (ref) refs.push(ref)
  }
  if (refs.length === 0) return 0
  const minStart = Math.min(...refs.map((ref) => ref.item.start))
  const maxEnd = Math.max(...refs.map((ref) => ref.item.end))
  const offset = maxEnd - minStart + 0.05
  let count = 0
  for (const ref of refs) {
    if (isTrackLocked(timeline, ref.track.type)) continue
    const copy = structuredClone(ref.item)
    copy.id = nanoid(10)
    copy.start = ref.item.start + offset
    copy.end = ref.item.end + offset
    itemsOf(ref.track).push(copy)
    count += 1
  }
  if (count > 0) normalizeTimeline(timeline)
  return count
}

export function pasteItems(timeline: Timeline, entries: ClipboardEntry[], at: number): number {
  let count = 0
  for (const entry of entries) {
    if (isTrackLocked(timeline, entry.trackType)) continue
    const track = findTrack(timeline, entry.trackType)
    if (!track) continue
    const copy = structuredClone(entry.item)
    const length = entry.item.end - entry.item.start
    copy.id = nanoid(10)
    copy.start = Math.max(0, at + entry.offset)
    copy.end = copy.start + length
    itemsOf(track).push(copy)
    count += 1
  }
  if (count > 0) normalizeTimeline(timeline)
  return count
}

export function selectionClipboard(items: ItemRef[]): ClipboardEntry[] {
  if (items.length === 0) return []
  const minStart = Math.min(...items.map(({ item }) => item.start))
  return items.map(({ track, item }) => ({
    trackType: track.type,
    item: structuredClone(item),
    offset: item.start - minStart,
  }))
}

export function sourceEndLimit(item: VideoItem, duration: number | undefined): number {
  if (!duration || !Number.isFinite(duration) || duration <= 0) return Number.POSITIVE_INFINITY
  const speed = Math.max(0.25, item.speed || 1)
  return item.start + Math.max(0.05, (duration - item.srcIn) / speed)
}

/** Minimum start allowed by the source in-point (0 for images / graphics). */
export function sourceStartLimit(item: VideoItem): number {
  const speed = Math.max(0.25, item.speed || 1)
  return Math.max(0, item.start - item.srcIn / speed)
}
