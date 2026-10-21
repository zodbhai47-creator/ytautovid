import type { Aspect, CaptionStyle } from '@/types/timeline'
import type { EditStyle } from '@/types/style'

interface CaptionOptions {
  upper?: boolean
  boxed?: boolean
  animation?: CaptionStyle['animation']
  activeColor?: string
  font?: string
  weight?: number
}

function captionFor(
  aspect: Aspect,
  size: number,
  posY: number,
  options: CaptionOptions = {},
): CaptionStyle {
  const portrait = aspect === '9:16' || aspect === '4:5'
  return {
    font: options.font ?? 'Montserrat',
    weight: options.weight ?? 800,
    size,
    color: '#ffffff',
    activeColor: options.activeColor ?? '#f5d0fe',
    stroke: portrait ? 6 : 4,
    strokeColor: '#09090f',
    bg: options.boxed
      ? { color: '#09090f', opacity: 0.58, radius: 10, padding: 14 }
      : undefined,
    shadow: 0.35,
    posY,
    maxLines: 2,
    maxChars: portrait ? 30 : 46,
    maxWords: portrait ? 3 : 4,
    case: options.upper ? 'upper' : 'normal',
    animation: options.animation ?? 'none',
  }
}

/**
 * The eight shipped presets are complete EditStyle recipes. Every field the
 * Style Studio can edit is represented here, so a preset is a real starting
 * point rather than card copy.
 */
export const BUILT_IN_EDIT_STYLES: EditStyle[] = [
  {
    id: 'documentary-clean',
    name: 'Documentary Clean',
    builtIn: true,
    aspect: '16:9',
    pacing: { avgBeat: 4.5, maxBroll: 5.2, silenceCut: 0.6, removeFillers: true },
    brollDensity: 0.58,
    graphicsDensity: 'medium',
    enabledGraphics: ['chapterTitle', 'lowerThird', 'quoteCard', 'statCounter', 'sourceTag'],
    maps: true,
    motion: { punchIns: true, punchInEvery: 10, zoomDrift: true, shake: false, whip: false },
    transitions: ['cut', 'fade', 'dip-black'],
    captions: captionFor('16:9', 52, 0.82, { activeColor: '#c4b5fd' }),
    look: { grade: 'matte', vignette: 0.18, grain: 0.06, letterbox: false },
    music: { mood: 'reflective documentary bed', gainDb: -20, duckDb: 12 },
    sfx: { enabled: false, pack: 'subtle' },
    accent: '#c084fc',
    directorNotes: 'Calm, observant and human. Let shots breathe and keep overlays factual.',
  },
  {
    id: 'history-archive',
    name: 'History Archive',
    builtIn: true,
    aspect: '16:9',
    pacing: { avgBeat: 4.6, maxBroll: 5, silenceCut: 0.62, removeFillers: true },
    brollDensity: 0.72,
    graphicsDensity: 'high',
    enabledGraphics: ['chapterTitle', 'dateStamp', 'lowerThird', 'statCounter', 'quoteCard', 'timeline', 'sourceTag'],
    maps: true,
    motion: { punchIns: false, punchInEvery: 12, zoomDrift: true, shake: false, whip: false },
    transitions: ['cut', 'dip-black', 'fade', 'dip-white'],
    captions: captionFor('16:9', 46, 0.8, { animation: 'fade', activeColor: '#f3d19c' }),
    look: { grade: 'vintage', vignette: 0.3, grain: 0.18, letterbox: true },
    music: { mood: 'archival strings and slow percussion', gainDb: -22, duckDb: 14 },
    sfx: { enabled: false, pack: 'subtle' },
    accent: '#d8b46a',
    directorNotes: 'Treat every shot like an archive plate: measured pacing, dates and provenance visible.',
  },
  {
    id: 'youtube-explainer',
    name: 'YouTube Explainer',
    builtIn: true,
    aspect: '16:9',
    pacing: { avgBeat: 3.1, maxBroll: 4, silenceCut: 0.38, removeFillers: true },
    brollDensity: 0.62,
    graphicsDensity: 'high',
    enabledGraphics: ['kineticTitle', 'lowerThird', 'statCounter', 'bulletList', 'barCompare', 'progressBar', 'subscribeCta'],
    maps: true,
    motion: { punchIns: true, punchInEvery: 3, zoomDrift: true, shake: true, whip: true },
    transitions: ['cut', 'slide-left', 'whip', 'zoom-through', 'wipe'],
    captions: captionFor('16:9', 58, 0.8, { boxed: true, activeColor: '#facc15' }),
    look: { grade: 'punchy', vignette: 0.1, grain: 0.02, letterbox: false },
    music: { mood: 'upbeat electronic explainer', gainDb: -18, duckDb: 10 },
    sfx: { enabled: false, pack: 'subtle' },
    accent: '#facc15',
    directorNotes: 'High clarity and momentum. Front-load the answer and punctuate key facts.',
  },
  {
    id: 'fast-shorts',
    name: 'Fast Shorts',
    builtIn: true,
    aspect: '9:16',
    pacing: { avgBeat: 2.2, maxBroll: 3.2, silenceCut: 0.3, removeFillers: true },
    brollDensity: 0.8,
    graphicsDensity: 'high',
    enabledGraphics: ['kineticTitle', 'lowerThird', 'statCounter', 'progressBar', 'subscribeCta'],
    maps: false,
    motion: { punchIns: true, punchInEvery: 2, zoomDrift: true, shake: true, whip: true },
    transitions: ['cut', 'whip', 'zoom-through', 'slide-up', 'blur'],
    captions: captionFor('9:16', 68, 0.68, {
      upper: true,
      boxed: true,
      activeColor: '#fde047',
      weight: 900,
    }),
    look: { grade: 'punchy', vignette: 0.12, grain: 0.03, letterbox: false },
    music: { mood: 'high-energy trap', gainDb: -16, duckDb: 8 },
    sfx: { enabled: false, pack: 'cinematic' },
    accent: '#a855f7',
    directorNotes: 'Short, loud and legible. A new visual idea every two seconds; never let a shot settle.',
  },
  {
    id: 'podcast-clips',
    name: 'Podcast Clips',
    builtIn: true,
    aspect: '9:16',
    pacing: { avgBeat: 2.8, maxBroll: 3.6, silenceCut: 0.34, removeFillers: true },
    brollDensity: 0.48,
    graphicsDensity: 'low',
    enabledGraphics: ['lowerThird', 'quoteCard', 'subscribeCta'],
    maps: false,
    motion: { punchIns: true, punchInEvery: 4, zoomDrift: false, shake: false, whip: false },
    transitions: ['cut', 'fade'],
    captions: captionFor('9:16', 60, 0.78, { boxed: true, activeColor: '#fda4af' }),
    look: { grade: 'warm', vignette: 0.18, grain: 0.04, letterbox: false },
    music: { mood: 'lofi podcast bed', gainDb: -24, duckDb: 15 },
    sfx: { enabled: false, pack: 'subtle' },
    accent: '#fb7185',
    directorNotes: 'Keep the speaker’s voice and personality central. Cutaways support the quote, not the edit.',
  },
  {
    id: 'cinematic-story',
    name: 'Cinematic Story',
    builtIn: true,
    aspect: '16:9',
    pacing: { avgBeat: 4.4, maxBroll: 5.5, silenceCut: 0.55, removeFillers: true },
    brollDensity: 0.8,
    graphicsDensity: 'medium',
    enabledGraphics: ['chapterTitle', 'kineticTitle', 'quoteCard', 'dateStamp', 'statCounter'],
    maps: true,
    motion: { punchIns: false, punchInEvery: 12, zoomDrift: true, shake: false, whip: false },
    transitions: ['cut', 'fade', 'dip-black', 'zoom-through'],
    captions: captionFor('16:9', 42, 0.86, { animation: 'fade', activeColor: '#e2b86b' }),
    look: { grade: 'teal-orange', vignette: 0.28, grain: 0.12, letterbox: true },
    music: { mood: 'orchestral trailer', gainDb: -20, duckDb: 14 },
    sfx: { enabled: false, pack: 'cinematic' },
    accent: '#e2b86b',
    directorNotes: 'Build a trailer-like arc. Hold wide shots, favour atmosphere and make the final beat land.',
  },
  {
    id: 'business-finance',
    name: 'Business / Finance',
    builtIn: true,
    aspect: '16:9',
    pacing: { avgBeat: 3.4, maxBroll: 4.4, silenceCut: 0.42, removeFillers: true },
    brollDensity: 0.55,
    graphicsDensity: 'high',
    enabledGraphics: ['statCounter', 'barCompare', 'kineticTitle', 'lowerThird', 'progressBar'],
    maps: true,
    motion: { punchIns: true, punchInEvery: 5, zoomDrift: true, shake: false, whip: false },
    transitions: ['cut', 'slide-left', 'fade', 'wipe'],
    captions: captionFor('16:9', 54, 0.82, { boxed: true, activeColor: '#7dd3fc' }),
    look: { grade: 'cool', vignette: 0.12, grain: 0.02, letterbox: false },
    music: { mood: 'corporate minimal pulse', gainDb: -20, duckDb: 12 },
    sfx: { enabled: false, pack: 'subtle' },
    accent: '#38bdf8',
    directorNotes: 'Clear claims, numbers and comparisons. Graphics should answer a question, not decorate.',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    builtIn: true,
    aspect: '16:9',
    pacing: { avgBeat: 4.2, maxBroll: 5, silenceCut: 0.58, removeFillers: true },
    brollDensity: 0.35,
    graphicsDensity: 'low',
    enabledGraphics: ['lowerThird', 'chapterTitle', 'dateStamp'],
    maps: false,
    motion: { punchIns: false, punchInEvery: 14, zoomDrift: true, shake: false, whip: false },
    transitions: ['cut', 'fade'],
    captions: captionFor('16:9', 40, 0.86, { activeColor: '#e5e7eb' }),
    look: { grade: 'none', vignette: 0.06, grain: 0, letterbox: false },
    music: null,
    sfx: { enabled: false, pack: 'subtle' },
    accent: '#e5e7eb',
    directorNotes: 'Restraint above all. Use only the shots and words that carry the idea.',
  },
]

export const BUILT_IN_STYLE_IDS = new Set(BUILT_IN_EDIT_STYLES.map((style) => style.id))

export function findBuiltInStyle(id: string): EditStyle | undefined {
  return BUILT_IN_EDIT_STYLES.find((style) => style.id === id)
}
