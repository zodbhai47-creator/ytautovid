import type { MapItem, Track } from '@/types/timeline'
import type { BeatPlan, DirectorPlan } from '@/types/generation'
import type { StyleConfig } from '@/lib/styleConfig'
import { findPlace, geocodePlace, type PlaceMatch } from '@/lib/pipeline/placeIndex'

interface Cue {
  place: PlaceMatch
  start: number
  end: number
}

interface CaptionGroup {
  start: number
  end: number
}

interface MapLook {
  projection: MapItem['projection']
  theme: MapItem['theme']
}

const MAP_SECONDS = 7.5
const MAX_MAP_SECONDS = 8

function lookFor(style: StyleConfig): MapLook {
  if (style.id === 'history-archive') return { projection: 'naturalEarth', theme: 'parchment' }
  if (style.id === 'cinematic-story') return { projection: 'globe', theme: 'dark' }
  if (style.id === 'documentary-clean') return { projection: 'naturalEarth', theme: 'dark' }
  if (style.id === 'minimal') return { projection: 'naturalEarth', theme: 'light' }
  return { projection: 'mercator', theme: 'dark' }
}

function beatPlace(beat: BeatPlan): PlaceMatch | null {
  return findPlace(`${beat.onScreenText ?? ''} ${beat.narration} ${beat.visual}`)
}

function geocodeQuery(beat: BeatPlan): string | null {
  const screen = (beat.onScreenText ?? '')
    .replace(/\b(?:chapter|part|episode|breaking|exclusive|watch|subscribe)\b/gi, ' ')
    .replace(/[^\p{L}\p{N}\s,'.-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (screen.length >= 3 && /^[\p{Lu}][\p{L}.'-]+(?:\s+[\p{Lu}][\p{L}.'-]+){0,3}$/u.test(screen)) {
    return screen
  }
  const visual = beat.visual ?? ''
  const match = visual.match(
    /\b(?:in|at|from|near|across|through|to)\s+([\p{Lu}][\p{L}.'-]+(?:\s+[\p{Lu}][\p{L}.'-]+){0,2})/u,
  )
  return match?.[1]?.trim() ?? null
}

function captionEndAt(groups: CaptionGroup[], start: number): number | null {
  const group = groups.find((entry) => start >= entry.start - 0.05 && start <= entry.end + 0.05)
  return group?.end ?? null
}

function cueLength(beat: BeatPlan, start: number, duration: number, captions: CaptionGroup[]): number {
  const captionEnd = captionEndAt(captions, start)
  const captionLength = captionEnd === null ? 0 : captionEnd - start
  const wordLength = Math.max(0.1, beat.end - beat.start)
  const wanted = Math.min(MAX_MAP_SECONDS, Math.max(MAP_SECONDS, Math.min(wordLength, MAX_MAP_SECONDS)))
  const target = captionLength > MAX_MAP_SECONDS ? captionLength : wanted
  return Math.max(0.5, Math.min(target, duration - start))
}

async function buildCues(plan: DirectorPlan, duration: number, captions: CaptionGroup[]): Promise<Cue[]> {
  const beats = [...plan.beats].sort((left, right) => left.start - right.start)
  const cues: Cue[] = []
  const lastSame = new Map<string, number>()
  let previousEnd = -1
  let geocodes = 0

  const push = (place: PlaceMatch, start: number, beat: BeatPlan): boolean => {
    if (cues.length >= 6) return false
    const safeStart = Math.max(0, Math.min(duration - 0.5, start))
    if (safeStart < previousEnd + 0.15) return false
    const length = cueLength(beat, safeStart, duration, captions)
    if (length < 1.2) return false
    const key = `${place.country}|${place.pinLabel ?? 'country'}`
    const same = lastSame.get(key)
    if (same !== undefined && safeStart - same < 18) return false
    const cue = {
      place: { ...place, index: 0 },
      start: Number(safeStart.toFixed(3)),
      end: Number(Math.min(duration, safeStart + length).toFixed(3)),
    }
    cues.push(cue)
    lastSame.set(key, safeStart)
    previousEnd = cue.end
    return true
  }

  const places = new Map<string, PlaceMatch>()
  for (const beat of beats) {
    const local = beatPlace(beat)
    if (local) {
      places.set(beat.id, local)
      continue
    }
    if (geocodes >= 2) continue
    const query = geocodeQuery(beat)
    if (!query) continue
    geocodes += 1
    const resolved = await geocodePlace(query)
    if (resolved) places.set(beat.id, resolved)
  }

  const intro = findPlace(`${plan.title} ${plan.summary}`)
  const firstBeat = beats[0]
  const firstPlace = firstBeat ? places.get(firstBeat.id) ?? null : null
  if (intro && firstBeat && (!firstPlace || firstBeat.start > 4.5)) {
    push(intro, 0, firstBeat)
  }

  for (const beat of beats) {
    const place = places.get(beat.id)
    if (!place) continue
    push(place, beat.start, beat)
  }

  // A single early mention should not leave a 43s edit with one 7s map. Add a
  // closing overview when the location remains the visual through-line.
  if (cues.length === 1 && duration >= 20 && beats.length > 0) {
    const first = cues[0]
    const closingBeat =
      [...beats].reverse().find((beat) => duration - beat.start >= MAP_SECONDS) ??
      beats[beats.length - 1]!
    const start = Math.max(first ? first.end + 0.2 : 0, closingBeat.start)
    if (first && duration - start >= 5) {
      push(first.place, start, closingBeat)
    }
  }

  return cues.sort((left, right) => left.start - right.start)
}

function makeMapItem(
  cue: Cue,
  index: number,
  previous: Cue | null,
  look: MapLook,
  accent: string,
): MapItem {
  const [lng, lat] = cue.place.center
  const projection = look.projection
  const startZoom = projection === 'globe' ? 1.02 : 1.12
  const endZoom = projection === 'globe' ? 1.58 : 2.05
  const localLength = cue.end - cue.start
  const pins =
    cue.place.pin && cue.place.pinLabel
      ? [{ lng: cue.place.pin[0], lat: cue.place.pin[1], label: cue.place.pinLabel, at: 0.38 }]
      : []
  const routeWindow = Math.min(2.8, Math.max(1.2, localLength - 1.8))
  const routes =
    previous?.place.pin && cue.place.pin && cue.start - previous.start < 24
      ? [
          {
            from: [previous.place.pin[0], previous.place.pin[1]] as [number, number],
            to: [cue.place.pin[0], cue.place.pin[1]] as [number, number],
            at: 0.72,
            dur: routeWindow,
            dashed: true,
          },
        ]
      : []

  const highlights: MapItem['highlight'] = [
    { name: cue.place.country, color: accent, at: 0.3 },
  ]
  if (previous && previous.place.country !== cue.place.country) {
    highlights.push({ name: previous.place.country, color: accent, at: 0.55 })
  }

  return {
    id: `map-${index + 1}`,
    start: cue.start,
    end: cue.end,
    projection,
    theme: look.theme,
    camera: [
      { t: 0, center: [lng, lat], zoom: startZoom },
      { t: localLength, center: [lng, lat], zoom: endZoom },
    ],
    highlight: highlights,
    pins,
    routes,
  }
}

/** Turns location mentions in the director plan into deterministic map scenes. */
export async function buildMapsTrack(
  plan: DirectorPlan,
  style: StyleConfig,
  duration: number,
  captions: CaptionGroup[] = [],
): Promise<Track | null> {
  if (!style.maps || duration < 6) return null
  const cues = await buildCues(plan, duration, captions)
  if (cues.length === 0) return null
  const look = lookFor(style)
  const items = cues.map((cue, index) =>
    makeMapItem(cue, index, index > 0 ? cues[index - 1] ?? null : null, look, style.accent),
  )
  return { id: 'maps', type: 'maps', items }
}
