import type { Project } from '@/types/timeline'
import type {
  AudioData,
  CutsData,
  DirectorData,
  SearchData,
  TranscriptData,
  VerifyData,
} from '@/types/generation'

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function dataFor(project: Project, step: 'audio' | 'transcribe' | 'cuts' | 'director' | 'search' | 'verify') {
  return record(project.pipeline[step].data)
}

export function readAudio(project: Project): AudioData | null {
  const data = dataFor(project, 'audio')
  if (!data) return null
  const { assetId, sourceAssetId, duration, sampleRate } = data
  if (typeof assetId !== 'string' || typeof duration !== 'number' || !(duration > 0)) return null
  return {
    assetId,
    sourceAssetId: typeof sourceAssetId === 'string' ? sourceAssetId : '',
    duration,
    sampleRate: typeof sampleRate === 'number' ? sampleRate : 16_000,
  }
}

export function readTranscript(project: Project): TranscriptData | null {
  const data = dataFor(project, 'transcribe')
  if (!data || !Array.isArray(data.words) || data.words.length === 0) return null
  if (typeof data.text !== 'string' || typeof data.duration !== 'number') return null
  return {
    text: data.text,
    words: data.words as TranscriptData['words'],
    duration: data.duration,
    language: typeof data.language === 'string' ? data.language : 'en',
    model: typeof data.model === 'string' ? data.model : 'nova-3',
  }
}

export function readCuts(project: Project): CutsData | null {
  const data = dataFor(project, 'cuts')
  if (!data || !Array.isArray(data.segments) || !Array.isArray(data.words)) return null
  if (typeof data.duration !== 'number' || typeof data.cutAssetId !== 'string') return null
  return {
    segments: data.segments as CutsData['segments'],
    words: data.words as CutsData['words'],
    duration: data.duration,
    originalDuration: typeof data.originalDuration === 'number' ? data.originalDuration : data.duration,
    removed: typeof data.removed === 'number' ? data.removed : 0,
    fillerCount: typeof data.fillerCount === 'number' ? data.fillerCount : 0,
    cutAssetId: data.cutAssetId,
    skipped: data.skipped === true,
  }
}

export function readDirector(project: Project): DirectorData | null {
  const data = dataFor(project, 'director')
  const plan = record(data?.plan)
  if (!data || !plan || !Array.isArray(plan.beats) || plan.beats.length === 0) return null
  if (typeof plan.title !== 'string') return null
  return {
    plan: {
      title: plan.title,
      summary: typeof plan.summary === 'string' ? plan.summary : '',
      hook: typeof plan.hook === 'string' ? plan.hook : '',
      beats: plan.beats as DirectorData['plan']['beats'],
    },
    provider: typeof data.provider === 'string' ? data.provider : 'unknown',
    model: typeof data.model === 'string' ? data.model : 'unknown',
  }
}

export function readSearch(project: Project): SearchData | null {
  const data = dataFor(project, 'search')
  if (!data || !Array.isArray(data.beats) || !Array.isArray(data.sources)) return null
  return {
    aspect: data.aspect === '9:16' || data.aspect === '1:1' || data.aspect === '4:5' ? data.aspect : '16:9',
    beats: data.beats as SearchData['beats'],
    sources: data.sources as SearchData['sources'],
  }
}

export function readVerify(project: Project): VerifyData | null {
  const data = dataFor(project, 'verify')
  if (!data || !Array.isArray(data.beats)) return null
  return {
    beats: data.beats as VerifyData['beats'],
    provider: typeof data.provider === 'string' ? data.provider : undefined,
    model: typeof data.model === 'string' ? data.model : undefined,
    verified: typeof data.verified === 'number' ? data.verified : 0,
  }
}
