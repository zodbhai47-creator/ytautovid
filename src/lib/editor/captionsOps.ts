import { nanoid } from 'nanoid'
import type { CaptionTrack, Timeline, Word } from '@/types/timeline'

type CaptionGroup = CaptionTrack['groups'][number]

function groupWords(timeline: Timeline, group: CaptionGroup): Word[] {
  const start = Math.max(0, group.wordIdx[0])
  const end = Math.min(timeline.words.length - 1, group.wordIdx[1])
  if (end < start) return []
  return timeline.words.slice(start, end + 1)
}

export function captionText(timeline: Timeline, group: CaptionGroup): string {
  return groupWords(timeline, group)
    .map((word) => word.text)
    .join(' ')
}

export function editCaptionText(timeline: Timeline, id: string, text: string): boolean {
  const groupIndex = timeline.captions.groups.findIndex((group) => group.id === id)
  if (groupIndex < 0) return false
  const group = timeline.captions.groups[groupIndex]!
  const tokens = text.trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return false

  const oldStart = Math.max(0, group.wordIdx[0])
  const oldEnd = Math.min(timeline.words.length - 1, group.wordIdx[1])
  const oldCount = Math.max(0, oldEnd - oldStart + 1)
  const start = group.start
  const end = Math.max(start + 0.05, group.end)
  const weights = tokens.map((token) => Math.max(1, token.length))
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  let cursor = start

  const nextWords: Word[] = tokens.map((token, index) => {
    const length = ((end - start) * weights[index]!) / total
    const wordStart = cursor
    cursor = index === tokens.length - 1 ? end : cursor + length
    return {
      text: token,
      start: wordStart,
      end: Math.max(wordStart + 0.03, cursor),
      confidence: 1,
    }
  })

  timeline.words = [
    ...timeline.words.slice(0, oldStart),
    ...nextWords,
    ...timeline.words.slice(oldEnd + 1),
  ]

  const delta = tokens.length - oldCount
  for (const [index, entry] of timeline.captions.groups.entries()) {
    if (index === groupIndex) {
      entry.wordIdx = [oldStart, oldStart + tokens.length - 1]
    } else if (entry.wordIdx[0] > oldEnd) {
      entry.wordIdx = [entry.wordIdx[0] + delta, entry.wordIdx[1] + delta]
    }
  }
  return true
}

export function splitCaptionGroup(timeline: Timeline, id: string): boolean {
  const index = timeline.captions.groups.findIndex((group) => group.id === id)
  if (index < 0) return false
  const group = timeline.captions.groups[index]!
  const [startIdx, endIdx] = group.wordIdx
  if (endIdx <= startIdx) return false
  const middle = Math.floor((startIdx + endIdx) / 2)
  const first = timeline.words[startIdx]
  const firstLast = timeline.words[middle]
  const second = timeline.words[middle + 1]
  const last = timeline.words[endIdx]
  if (!first || !firstLast || !second || !last) return false

  const firstGroup: CaptionGroup = {
    id: group.id,
    start: first.start,
    end: firstLast.end + 0.08,
    wordIdx: [startIdx, middle],
  }
  const secondGroup: CaptionGroup = {
    id: `cap-${nanoid(6)}`,
    start: second.start,
    end: last.end + 0.08,
    wordIdx: [middle + 1, endIdx],
  }
  timeline.captions.groups.splice(index, 1, firstGroup, secondGroup)
  return true
}

export function mergeCaptionGroup(timeline: Timeline, id: string): boolean {
  const index = timeline.captions.groups.findIndex((group) => group.id === id)
  if (index < 0 || index >= timeline.captions.groups.length - 1) return false
  const group = timeline.captions.groups[index]!
  const next = timeline.captions.groups[index + 1]!
  group.start = Math.min(group.start, next.start)
  group.end = Math.max(group.end, next.end)
  group.wordIdx = [Math.min(group.wordIdx[0], next.wordIdx[0]), Math.max(group.wordIdx[1], next.wordIdx[1])]
  timeline.captions.groups.splice(index + 1, 1)
  return true
}

export function setCaptionEnabled(timeline: Timeline, enabled: boolean): void {
  timeline.captions.enabled = enabled
}
