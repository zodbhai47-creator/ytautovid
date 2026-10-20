import type { MapItem, Track } from '@/types/timeline'
import type { BeatPlan, DirectorPlan } from '@/types/generation'
import type { StyleConfig } from '@/lib/styleConfig'
import { findPlace, type PlaceMatch } from '@/lib/pipeline/placeIndex'

interface Cue {
  place: PlaceMatch
  start: number
  end: number
}

interface MapLook {
  projection: MapItem['projection']
  theme: MapItem['theme']
}

function lookFor(style: StyleConfig): MapLook {
  if (style.id === 'history-archive') return { projection: 'naturalEarth', theme: 'parchment' }
  if (style.id === 'cinematic-story') return { projection: 'globe', theme: 'dark' }
  if (style.id === 'documentary-clean') return { projection: 'naturalEarth', theme: 'dark' }
  if (style.id === 'minimal') return { projection: 'naturalEarth', theme: 'light' }
  return { projection: 'mercator', theme: 'dark' }
}

function beatPlace(beat: BeatPlan): PlaceMatch | null {
  return findPlace(`${beat.onScreenText ?? ''} ${beat.narration}`)
}

function cueStart(beat: BeatPlan, previousEnd: number): number {
  return Math.max(0.18, beat.start + 0.2, previousEnd + 0.55)
}

function cueLength(beat: BeatPlan, start: number, duration: number): number {
  const wanted = Math.min(4.7, Math.max(3.1, beat.end - beat.start + 0.7))
  return Math.min(wanted, duration - start)
}

function buildCues(plan: DirectorPlan, duration: number): Cue[] {
  const beats = [...plan.beats].sort((left, right) => left.start - right.start)
  const cues: Cue[] = []
  const seen = new Set<string>()
  let previousEnd = 0

  const push = (place: PlaceMatch | null, start: number, beat: BeatPlan | null) => {
    if (!place || cues.length >= 3) return
    const key = `${place.country}|${place.pinLabel ?? 'country'}`
    if (seen.has(key)) return
    const safeStart = beat ? cueStart(beat, previousEnd) : Math.max(0.18, start)
    if (beat && safeStart > beat.end + 0.6) return
    if (safeStart >= duration - 2.8) return
    const length = beat
      ? cueLength(beat, safeStart, duration)
      : Math.min(4.6, duration - safeStart)
    if (length < 2.8) return
    const end = Math.min(duration, safeStart + length)
    cues.push({ place: { ...place, index: 0 }, start: Number(safeStart.toFixed(3)), end: Number(end.toFixed(3)) })
    seen.add(key)
    previousEnd = end
  }

  const intro = findPlace(`${plan.title} ${plan.summary}`)
  const firstBeat = beats[0]
  const firstBeatPlace = firstBeat ? beatPlace(firstBeat) : null
  const firstBeatStart = firstBeat?.start ?? duration
  if (intro && (!firstBeatPlace || firstBeatStart > 5.5)) {
    push(intro, 0.18, null)
  }

  for (const beat of beats) {
    const place = beatPlace(beat)
    if (!place) continue
    push(place, beat.start + 0.2, beat)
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
  const startZoom = projection === 'globe' ? 1.02 : 1.14
  const endZoom = projection === 'globe' ? 1.55 : 2.3
  const pins = cue.place.pin && cue.place.pinLabel
    ? [{ lng: cue.place.pin[0], lat: cue.place.pin[1], label: cue.place.pinLabel, at: 0.55 }]
    : []
  const routes =
    previous?.place.pin && cue.place.pin && cue.start - previous.start < 22
      ? [{
          from: [previous.place.pin[0], previous.place.pin[1]] as [number, number],
          to: [cue.place.pin[0], cue.place.pin[1]] as [number, number],
          at: 0.65,
          dur: Math.min(2.3, cue.end - cue.start - 1.2),
          dashed: true,
        }]
      : []

  return {
    id: `map-${index + 1}`,
    start: cue.start,
    end: cue.end,
    projection,
    theme: look.theme,
    camera: [
      { t: 0, center: [lng, lat], zoom: startZoom },
      { t: cue.end - cue.start, center: [lng, lat], zoom: endZoom },
    ],
    highlight: [{ name: cue.place.country, color: accent, at: 0.38 }],
    pins,
    routes,
  }
}

/** Turns location mentions in the director plan into deterministic map scenes. */
export function buildMapsTrack(
  plan: DirectorPlan,
  style: StyleConfig,
  duration: number,
): Track | null {
  if (!style.maps || duration < 6) return null
  const cues = buildCues(plan, duration)
  if (cues.length === 0) return null
  const look = lookFor(style)
  const items = cues.map((cue, index) =>
    makeMapItem(cue, index, index > 0 ? cues[index - 1] ?? null : null, look, style.accent),
  )
  return { id: 'maps', type: 'maps', items }
}
