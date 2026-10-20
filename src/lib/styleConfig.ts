import type { Aspect, CaptionStyle, Look } from '@/types/timeline'
import { styleSummary } from '@/lib/stylePresets'

export interface StylePacing {
  avgBeat: number
  maxBroll: number
  silenceCut: number
  removeFillers: boolean
  brollDensity: number
}

export interface StyleConfig {
  id: string
  name: string
  aspect: Aspect
  pacing: StylePacing
  caption: CaptionStyle
  look: Look
  accent: string
}

function captionFor(aspect: Aspect, upper: boolean, boxed: boolean): CaptionStyle {
  const portrait = aspect === '9:16' || aspect === '4:5'
  return {
    font: 'Montserrat',
    weight: 800,
    size: portrait ? 64 : 52,
    color: '#ffffff',
    activeColor: '#f5d0fe',
    stroke: portrait ? 7 : 5,
    strokeColor: '#09090f',
    bg: boxed ? { color: '#09090f', opacity: 0.55, radius: 10, padding: 14 } : undefined,
    shadow: 0.35,
    posY: portrait ? 0.74 : 0.82,
    maxLines: 2,
    maxChars: portrait ? 32 : 48,
    maxWords: portrait ? 3 : 4,
    case: upper ? 'upper' : 'normal',
    animation: 'fade',
  }
}

function config(
  id: string,
  pacing: StylePacing,
  look: Look,
  caption: CaptionStyle,
  accent: string,
): StyleConfig {
  const summary = styleSummary(id)
  return { id: summary.id, name: summary.name, aspect: summary.aspect, pacing, look, caption, accent }
}

/** Built-in pacing, caption and grade defaults until Style Studio becomes editable. */
export function styleConfig(id: string): StyleConfig {
  switch (id) {
    case 'history-archive':
      return config(
        id,
        { avgBeat: 4.6, maxBroll: 5, silenceCut: 0.62, removeFillers: true, brollDensity: 0.72 },
        { grade: 'vintage', vignette: 0.3, grain: 0.18, letterbox: true },
        captionFor('16:9', false, false),
        '#d8b46a',
      )
    case 'youtube-explainer':
      return config(
        id,
        { avgBeat: 3.1, maxBroll: 4, silenceCut: 0.38, removeFillers: true, brollDensity: 0.62 },
        { grade: 'punchy', vignette: 0.1, grain: 0.02, letterbox: false },
        captionFor('16:9', false, true),
        '#facc15',
      )
    case 'fast-shorts':
      return config(
        id,
        { avgBeat: 2.2, maxBroll: 3.2, silenceCut: 0.3, removeFillers: true, brollDensity: 0.8 },
        { grade: 'punchy', vignette: 0.12, grain: 0.03, letterbox: false },
        captionFor('9:16', true, false),
        '#a855f7',
      )
    case 'podcast-clips':
      return config(
        id,
        { avgBeat: 2.8, maxBroll: 3.6, silenceCut: 0.34, removeFillers: true, brollDensity: 0.48 },
        { grade: 'warm', vignette: 0.18, grain: 0.04, letterbox: false },
        captionFor('9:16', false, true),
        '#fb7185',
      )
    case 'cinematic-story':
      return config(
        id,
        { avgBeat: 4.4, maxBroll: 5.5, silenceCut: 0.55, removeFillers: true, brollDensity: 0.8 },
        { grade: 'teal-orange', vignette: 0.28, grain: 0.12, letterbox: true },
        captionFor('16:9', false, false),
        '#e2b86b',
      )
    case 'business-finance':
      return config(
        id,
        { avgBeat: 3.4, maxBroll: 4.4, silenceCut: 0.42, removeFillers: true, brollDensity: 0.55 },
        { grade: 'cool', vignette: 0.12, grain: 0.02, letterbox: false },
        captionFor('16:9', false, false),
        '#38bdf8',
      )
    case 'minimal':
      return config(
        id,
        { avgBeat: 4.2, maxBroll: 5, silenceCut: 0.58, removeFillers: true, brollDensity: 0.35 },
        { grade: 'none', vignette: 0.06, grain: 0, letterbox: false },
        captionFor('16:9', false, false),
        '#e5e7eb',
      )
    case 'documentary-clean':
    default:
      return config(
        'documentary-clean',
        { avgBeat: 4.5, maxBroll: 5.2, silenceCut: 0.6, removeFillers: true, brollDensity: 0.58 },
        { grade: 'matte', vignette: 0.18, grain: 0.06, letterbox: false },
        captionFor('16:9', false, false),
        '#c084fc',
      )
  }
}

export const FILLER_WORDS = new Set([
  'um',
  'uh',
  'erm',
  'er',
  'ah',
  'eh',
  'hmm',
  'mm',
  'mhm',
  'uh-huh',
  'you know',
])
