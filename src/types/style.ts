import type { Aspect, CaptionStyle, GraphicTemplate, Look, Transition } from './timeline'

/** A saved editing style (preset). */
export interface EditStyle {
  id: string
  name: string
  builtIn: boolean
  aspect: Aspect
  pacing: {
    avgBeat: number
    maxBroll: number
    silenceCut: number
    removeFillers: boolean
  }
  brollDensity: number // 0..1 share of runtime covered by b-roll
  graphicsDensity: 'low' | 'medium' | 'high'
  enabledGraphics: GraphicTemplate[]
  maps: boolean
  motion: {
    punchIns: boolean
    punchInEvery: number
    zoomDrift: boolean
    shake: boolean
    whip: boolean
  }
  transitions: Transition['kind'][]
  captions: CaptionStyle
  look: Look
  music: { mood: string; gainDb: number; duckDb: number } | null
  sfx: { enabled: boolean; pack: 'subtle' | 'cinematic' }
  accent: string // graphics accent color
  directorNotes: string // free text added to the AI prompt
}
