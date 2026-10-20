import type { CaptionStyle, CaptionTrack, Word } from '@/types/timeline'

/** Groups timeline words into short, readable caption cards. */
export function buildCaptions(words: Word[], style: CaptionStyle): CaptionTrack {
  const groups: CaptionTrack['groups'] = []
  let index = 0

  while (index < words.length) {
    const start = index
    let text = ''
    let end = index

    while (end < words.length) {
      const word = words[end]!
      const next = text ? `${text} ${word.text}` : word.text
      if (text && (next.length > style.maxChars || end - start >= style.maxWords)) break
      if (text && word.start - (words[end - 1]?.end ?? word.start) > 0.7) break
      text = next
      if (/[.!?]$/.test(word.text)) {
        end += 1
        break
      }
      end += 1
    }

    if (end === start) break
    const first = words[start]!
    const last = words[end - 1]!
    groups.push({
      id: `cap-${groups.length + 1}`,
      start: first.start,
      end: last.end + 0.08,
      wordIdx: [start, end - 1],
    })
    index = end
  }

  return { enabled: groups.length > 0, groups, style }
}
