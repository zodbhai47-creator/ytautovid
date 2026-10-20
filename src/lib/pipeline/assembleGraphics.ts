import type { Aspect, GraphicItem, GraphicTemplate, Rect, Track } from '@/types/timeline'
import type { BeatPlan, DirectorPlan } from '@/types/generation'
import type { StyleConfig } from '@/lib/styleConfig'
import { GRAPHIC_BOXES, GRAPHIC_ENTER, type GraphicBoxKey } from '@/lib/pipeline/graphicLayout'

interface Candidate {
  item: GraphicItem
  priority: number
}

const DENSITY_SECONDS: Record<StyleConfig['graphicsDensity'], number> = {
  low: 14,
  medium: 8,
  high: 4.8,
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'their',
  'about', 'what', 'when', 'where', 'why', 'how', 'are', 'was', 'were', 'has',
])

function clean(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

function shorten(value: string, max: number): string {
  const text = clean(value)
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > max * 0.55 ? cut.slice(0, space) : cut).trimEnd()}…`
}

function firstSentence(value: string): string {
  const text = clean(value)
  const match = /^(.{12,90}?[.!?])(?:\s|$)/.exec(text)
  return match?.[1] ?? shorten(text, 78)
}

function screenTitle(beat: BeatPlan): string {
  return shorten(beat.onScreenText?.trim() || firstSentence(beat.narration), 62)
}

function highlightWord(title: string): string {
  const words = title
    .split(/\s+/)
    .map((word) => word.replace(/[^a-z0-9]/gi, ''))
    .filter((word) => word.length >= 5 && !STOP_WORDS.has(word.toLowerCase()))
  const chosen = words.sort((left, right) => right.length - left.length)[0] ?? ''
  return chosen.toLowerCase()
}

function sentenceFor(narration: string, index: number): string {
  const matches = narration.match(/[^.!?]+[.!?]?/g) ?? []
  let cursor = 0
  for (const sentence of matches) {
    const start = narration.indexOf(sentence, cursor)
    const end = start + sentence.length
    if (index >= start && index <= end) return clean(sentence)
    cursor = end
  }
  return clean(narration)
}

interface StatCue {
  value: number
  suffix: string
  label: string
}

const STAT_RE = /(-?\d[\d,]*(?:\.\d+)?)\s*(%|percent|million|billion|thousand|years?|months?|days?|people|countries|kilometers?|kilometres?|km|miles?|dollars?)?/gi

function findStat(narration: string): StatCue | null {
  STAT_RE.lastIndex = 0
  for (let match = STAT_RE.exec(narration); match; match = STAT_RE.exec(narration)) {
    const raw = Number.parseFloat(match[1]?.replace(/,/g, '') ?? '')
    if (!Number.isFinite(raw)) continue
    const unit = (match[2] ?? '').toLowerCase()
    if (!unit && raw >= 1900 && raw <= 2099) continue
    const suffix = unit === 'percent' ? '%'
      : unit === 'million' ? 'M'
        : unit === 'billion' ? 'B'
          : unit === 'thousand' ? 'K'
            : unit === 'year' || unit === 'years' ? ' yrs'
              : unit === 'month' || unit === 'months' ? ' mo'
                : unit === 'day' || unit === 'days' ? ' days'
                  : match[2] ?? ''
    const sentence = sentenceFor(narration, match.index)
    const label = shorten(
      clean(sentence.replace(match[0], ' ').replace(/^[,.;:\s]+/, '')) || 'the story in numbers',
      68,
    )
    return { value: raw, suffix, label: label.charAt(0).toUpperCase() + label.slice(1) }
  }
  return null
}

function findYear(text: string): string | null {
  const match = /\b(1[5-9]\d{2}|20\d{2})\b/.exec(text)
  return match?.[1] ?? null
}

function findQuote(text: string): string | null {
  const match = /["“]([^"”]{18,130})["”]/.exec(text)
  return match?.[1]?.trim() ?? null
}

function makeItem(
  template: GraphicTemplate,
  id: string,
  start: number,
  end: number,
  props: GraphicItem['props'],
  box: Rect,
): GraphicItem {
  return {
    id,
    template,
    props,
    box,
    start,
    end,
    animIn: GRAPHIC_ENTER[template].animIn,
    animOut: GRAPHIC_ENTER[template].animOut,
  }
}

function addCandidate(
  list: Candidate[],
  enabled: Set<GraphicTemplate>,
  template: GraphicTemplate,
  id: string,
  start: number,
  end: number,
  props: GraphicItem['props'],
  aspect: Aspect,
  priority: number,
  duration: number,
): void {
  if (!enabled.has(template)) return
  const safeStart = Math.max(0.12, Math.min(duration - 1.4, start))
  const safeEnd = Math.min(duration, Math.max(safeStart + 1.35, Math.min(duration, end)))
  if (safeEnd - safeStart < 1.35) return
  const box = GRAPHIC_BOXES[aspect][template as GraphicBoxKey] ?? { x: 0.06, y: 0.08, w: 0.4, h: 0.1 }
  list.push({
    item: makeItem(
      template,
      id,
      Number(safeStart.toFixed(3)),
      Number(safeEnd.toFixed(3)),
      props,
      box,
    ),
    priority,
  })
}

function buildCandidates(
  plan: DirectorPlan,
  style: StyleConfig,
  duration: number,
): Candidate[] {
  const enabled = new Set(style.enabledGraphics)
  const accent = style.accent
  const beats = [...plan.beats].sort((left, right) => left.start - right.start)
  if (beats.length === 0) return []
  const candidates: Candidate[] = []
  const opener = beats[0]!
  const openerLength = Math.min(4.4, Math.max(2.5, opener.end - opener.start + 0.35))

  addCandidate(
    candidates, enabled, 'kineticTitle', 'graphic-open', 0.18, 0.18 + openerLength,
    {
      text: shorten(plan.title || firstSentence(opener.narration), 62),
      highlight: highlightWord(plan.title),
      kicker: shorten(style.name, 24),
      accent,
    },
    style.aspect, 120, duration,
  )

  const chapterStep = beats.length >= 8 ? Math.floor(beats.length / 3) : 0
  const chapterIndices = chapterStep > 0 ? [chapterStep, chapterStep * 2] : []
  chapterIndices.forEach((index, chapter) => {
    const beat = beats[index]
    if (!beat) return
    addCandidate(
      candidates, enabled, 'chapterTitle', `graphic-chapter-${chapter + 1}`,
      beat.start + 0.18, beat.start + 3.7,
      {
        label: `PART 0${chapter + 2}`,
        title: screenTitle(beat),
        subtitle: shorten(plan.summary || plan.title, 55),
        accent,
      },
      style.aspect, 88, duration,
    )
  })

  beats.forEach((beat, index) => {
    const length = Math.min(3.6, Math.max(2.1, beat.end - beat.start + 0.55))
    const onScreen = beat.onScreenText?.trim()
    if (onScreen) {
      addCandidate(
        candidates, enabled, 'lowerThird', `graphic-lower-${index + 1}`,
        beat.start + 0.22, beat.start + 0.22 + length,
        {
          title: shorten(onScreen, 42),
          subtitle: shorten(plan.title, 56),
          tag: 'INSIGHT',
          accent,
        },
        style.aspect, 70, duration,
      )
    }

    const stat = findStat(beat.narration)
    if (stat) {
      addCandidate(
        candidates, enabled, 'statCounter', `graphic-stat-${index + 1}`,
        beat.start + 0.25, beat.start + 0.25 + Math.min(4, length + 0.4),
        {
          value: stat.value,
          suffix: stat.suffix,
          label: stat.label,
          kicker: shorten(onScreen || 'BY THE NUMBERS', 26),
          accent,
        },
        style.aspect, 82, duration,
      )
    }

    const year = findYear(`${onScreen ?? ''} ${beat.narration}`)
    if (year) {
      addCandidate(
        candidates, enabled, 'dateStamp', `graphic-date-${index + 1}`,
        beat.start + 0.2, beat.start + 2.9,
        { date: year, label: 'ARCHIVE', accent },
        style.aspect, 68, duration,
      )
    }

    const quote = findQuote(`${onScreen ?? ''} ${beat.narration}`)
    if (quote) {
      addCandidate(
        candidates, enabled, 'quoteCard', `graphic-quote-${index + 1}`,
        beat.start + 0.25, beat.start + Math.min(4.4, length + 1),
        { quote, author: shorten(plan.title, 42), accent },
        style.aspect, 64, duration,
      )
    }
  })

  if (enabled.has('subscribeCta') && duration > 8) {
    addCandidate(
      candidates, enabled, 'subscribeCta', 'graphic-cta',
      Math.max(0, duration - 4), duration - 0.15,
      { label: 'Subscribe for more', handle: '@autoedit.studio', accent },
      style.aspect, 76, duration,
    )
  }

  return candidates
}

function choose(candidates: Candidate[], density: StyleConfig['graphicsDensity'], duration: number): GraphicItem[] {
  const minimum = duration >= 6 ? 2 : 1
  const maxItems = Math.max(minimum, Math.min(10, Math.round(duration / DENSITY_SECONDS[density])))
  const selected: GraphicItem[] = []

  for (const candidate of [...candidates].sort((left, right) => right.priority - left.priority)) {
    if (selected.length >= maxItems) break
    const item = candidate.item
    const clashes = selected.some(
      (other) => item.start < other.end + 0.75 && item.end > other.start - 0.75,
    )
    if (!clashes) selected.push(item)
  }

  return selected.sort((left, right) => left.start - right.start)
}

/** Emits style-approved, plan-timed graphics without renderer-global state. */
export function buildGraphicsTrack(
  plan: DirectorPlan,
  style: StyleConfig,
  duration: number,
): Track | null {
  if (duration < 2 || style.enabledGraphics.length === 0) return null
  const items = choose(buildCandidates(plan, style, duration), style.graphicsDensity, duration)
  return items.length > 0 ? { id: 'graphics', type: 'graphics', items } : null
}
