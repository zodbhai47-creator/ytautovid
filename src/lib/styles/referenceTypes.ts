import type { Aspect } from '@/types/timeline'

export interface ReferenceFrame {
  time: number
  dataUrl: string
}

export interface ReferenceStats {
  duration: number
  width: number
  height: number
  aspect: Aspect
  sourceAspect: string
  cutCount: number
  cutsPerMinute: number
  avgShotLength: number
  colorTemp: 'warm' | 'neutral' | 'cool'
  warmth: number
  avgRgb: [number, number, number]
  letterbox: boolean
  letterboxPercent: number
  sampleFps: number
  threshold: number
}

export interface ReferenceAnalysis {
  stats: ReferenceStats
  frames: ReferenceFrame[]
  contactSheet: string
}

export type ReferenceProgress = (label: string) => void
