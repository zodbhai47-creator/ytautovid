import type { Aspect, Credit, Word } from './timeline'

export type StockSource = Credit['source']
export type StockKind = 'video' | 'image'

export interface TranscriptData {
  text: string
  words: Word[]
  duration: number
  language: string
  model: string
}

export interface AudioData {
  assetId: string
  sourceAssetId: string
  duration: number
  sampleRate: number
}

export interface CutSegment {
  start: number
  end: number
}

export interface CutsData {
  segments: CutSegment[]
  words: Word[]
  duration: number
  originalDuration: number
  removed: number
  fillerCount: number
  cutAssetId: string
  /** Voiceover mode uses the full voice track and does not build a cut list. */
  skipped?: boolean
}

export interface BeatPlan {
  id: string
  start: number
  end: number
  narration: string
  queries: [string, string, string]
  visual: string
  onScreenText?: string
  /** Historical beats prefer public-domain archive footage when scores tie. */
  era?: 'old' | 'history' | 'modern'
  /** Optional provider hints from the director (metadata only; ranking is by vision score). */
  sourceHints?: string[]
  /** Director marks a hero beat; it may use a slightly longer 5–6s shot. */
  important?: boolean
}

export interface DirectorPlan {
  title: string
  summary: string
  hook: string
  beats: BeatPlan[]
}

export interface DirectorData {
  plan: DirectorPlan
  provider: string
  model: string
}

export interface FootageCandidate {
  id: string
  source: StockSource
  kind: StockKind
  title: string
  author: string
  license: string
  licenseUrl?: string
  pageUrl: string
  url: string
  thumbUrl: string
  width: number
  height: number
  duration?: number
  queryRank: number
}

export interface BeatSearch {
  beatId: string
  queries: string[]
  candidates: FootageCandidate[]
  error?: string
}

export interface SearchData {
  aspect: Aspect
  beats: BeatSearch[]
  sources: { id: string; count: number; error?: string }[]
}

export interface CandidateScore {
  candidateId: string
  /** Normalized 0–1 literal-match score. */
  score: number
  reason: string
}

export interface BeatVerify {
  beatId: string
  scores: CandidateScore[]
  winnerId?: string
  /** Best unverified fallback when no shot reaches 0.75. */
  fallbackId?: string
  error?: string
}

export interface VerifyData {
  beats: BeatVerify[]
  provider?: string
  model?: string
  verified: number
}

export interface AssembleData {
  duration: number
  beats: number
  brollClips: number
  captions: number
  credits: number
  graphics: number
  maps: number
}

export interface ValidationCheck {
  id: string
  label: string
  ok: boolean
  detail: string
}

export interface ValidateData {
  ok: boolean
  checks: ValidationCheck[]
}

export type PipelineStepId =
  | 'audio'
  | 'transcribe'
  | 'cuts'
  | 'director'
  | 'search'
  | 'verify'
  | 'assemble'
  | 'validate'
