import type { CaptionStyle, Look, Project, Timeline } from '@/types/timeline'
import type { StylePacing } from '@/lib/styleConfig'
import { styleConfig } from '@/lib/styleConfig'

export type Density = 'low' | 'medium' | 'high'

export interface Draft {
  caption: CaptionStyle
  look: Look
  accent: string
  graphicsDensity: Density
  maps: boolean
  pacing: StylePacing
  audio: { musicGainDb: number; duckAmountDb: number; normalizeLufs: -14 | -16 }
}

export function draftFrom(project: Project, timeline: Timeline): Draft {
  const base = styleConfig(project.styleId)
  return {
    caption: structuredClone(timeline.captions.style),
    look: structuredClone(timeline.look),
    accent: project.styleOverrides?.accent ?? base.accent,
    graphicsDensity: project.styleOverrides?.graphicsDensity ?? base.graphicsDensity,
    maps: project.styleOverrides?.maps ?? base.maps,
    pacing: {
      avgBeat: project.styleOverrides?.avgBeat ?? base.pacing.avgBeat,
      maxBroll: project.styleOverrides?.maxBroll ?? base.pacing.maxBroll,
      silenceCut: project.styleOverrides?.silenceCut ?? base.pacing.silenceCut,
      removeFillers: project.styleOverrides?.removeFillers ?? base.pacing.removeFillers,
      brollDensity: project.styleOverrides?.brollDensity ?? base.pacing.brollDensity,
    },
    audio: {
      musicGainDb: timeline.audio.music?.gainDb ?? project.styleOverrides?.musicGainDb ?? -18,
      duckAmountDb: timeline.audio.music?.duck.amountDb ?? project.styleOverrides?.duckAmountDb ?? 12,
      normalizeLufs: timeline.audio.normalizeLufs,
    },
  }
}

export function resetDraft(project: Project): Draft {
  const base = styleConfig(project.styleId)
  return {
    caption: structuredClone(base.caption),
    look: structuredClone(base.look),
    accent: base.accent,
    graphicsDensity: base.graphicsDensity,
    maps: base.maps,
    pacing: { ...base.pacing },
    audio: { musicGainDb: -18, duckAmountDb: 12, normalizeLufs: -14 },
  }
}
