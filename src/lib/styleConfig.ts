import type { Aspect, CaptionStyle, GraphicTemplate, Look, Transition } from '@/types/timeline'
import type { EditStyle } from '@/types/style'
import { findStyle } from '@/lib/stylePresets'
import { BUILT_IN_EDIT_STYLES } from '@/lib/styles/styleCatalog'

export interface StylePacing {
  avgBeat: number
  maxBroll: number
  silenceCut: number
  removeFillers: boolean
  brollDensity: number
}

export type GraphicsDensity = 'low' | 'medium' | 'high'

export interface StyleConfig {
  id: string
  name: string
  aspect: Aspect
  pacing: StylePacing
  caption: CaptionStyle
  look: Look
  accent: string
  /** How often generated overlays may appear. */
  graphicsDensity: GraphicsDensity
  /** Templates the assembler is allowed to emit for this style. */
  enabledGraphics: GraphicTemplate[]
  /** Whether location mentions in the plan may become animated maps. */
  maps: boolean
  motion: EditStyle['motion']
  transitions: Transition['kind'][]
  music: EditStyle['music']
  sfx: EditStyle['sfx']
  directorNotes: string
}

/** Derives the pipeline's flat config from any complete EditStyle, saved or draft. */
export function configFromStyle(style: EditStyle): StyleConfig {
  return {
    id: style.id,
    name: style.name,
    aspect: style.aspect,
    pacing: { ...style.pacing, brollDensity: style.brollDensity },
    caption: style.captions,
    look: style.look,
    accent: style.accent,
    graphicsDensity: style.graphicsDensity,
    enabledGraphics: style.enabledGraphics,
    maps: style.maps,
    motion: style.motion,
    transitions: style.transitions,
    music: style.music,
    sfx: style.sfx,
    directorNotes: style.directorNotes,
  }
}

export function styleConfig(id: string): StyleConfig {
  return configFromStyle(findStyle(id) ?? BUILT_IN_EDIT_STYLES[0]!)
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
