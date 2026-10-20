import type { Project, Word } from '@/types/timeline'
import type { AudioData, TranscriptData } from '@/types/generation'
import type { StoredAsset } from '@/lib/db'
import { getBlob } from '@/lib/db'
import { api } from '@/lib/api'

interface TokenResponse {
  ok: boolean
  token?: string
  expiresIn?: number
  baseUrl?: string
  error?: string
}

function readWords(value: unknown): Word[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return []
    const record = entry as Record<string, unknown>
    const start = typeof record.start === 'number' ? record.start : null
    const end = typeof record.end === 'number' ? record.end : null
    const raw = typeof record.punctuated_word === 'string' ? record.punctuated_word : record.word
    const text = typeof raw === 'string' ? raw.trim() : ''
    if (start === null || end === null || !text || end <= start) return []
    return [
      {
        text,
        start,
        end,
        confidence: typeof record.confidence === 'number' ? record.confidence : 0.8,
      },
    ]
  })
}

function alternative(data: unknown): Record<string, unknown> | null {
  const record = data as Record<string, unknown> | null
  const results = record?.results as Record<string, unknown> | undefined
  const channels = results?.channels
  if (!Array.isArray(channels)) return null
  const channel = channels[0] as Record<string, unknown> | undefined
  const alternatives = channel?.alternatives
  if (!Array.isArray(alternatives)) return null
  return (alternatives[0] as Record<string, unknown> | undefined) ?? null
}

/** Uploads the local voice WAV straight to Deepgram with a short-lived token. */
export async function transcribe(
  project: Project,
  assets: StoredAsset[],
  data: AudioData,
  onProgress: (label: string) => void,
): Promise<{ project: Project; data: TranscriptData }> {
  onProgress('Requesting a Deepgram token')
  const token = await api<TokenResponse>('/api/deepgram-token', { method: 'POST', body: '{}' })
  if (!token.ok || !token.token) throw new Error(token.error ?? 'Could not create a Deepgram token.')

  const asset = assets.find((item) => item.id === data.assetId)
  if (!asset?.blobKey) throw new Error('The extracted voice track is missing.')
  const blob = await getBlob(asset.blobKey)
  if (!blob) throw new Error('The extracted voice track was evicted from browser storage.')

  const model = 'nova-3'
  const params = new URLSearchParams({
    model,
    smart_format: 'true',
    punctuate: 'true',
    utterances: 'true',
    filler_words: 'true',
    language: 'en',
  })
  const base = (token.baseUrl ?? 'https://api.deepgram.com').replace(/\/+$/, '')

  onProgress(`Transcribing ${Math.round(data.duration)}s with Deepgram ${model}`)
  const response = await fetch(`${base}/v1/listen?${params.toString()}`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token.token}`,
      'content-type': 'audio/wav',
      accept: 'application/json',
    },
    body: blob,
  })

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const record = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : null
    const detail =
      (typeof record?.err_msg === 'string' && record.err_msg) ||
      (typeof record?.error === 'string' && record.error) ||
      `Deepgram returned HTTP ${response.status}.`
    throw new Error(detail)
  }

  const best = alternative(payload)
  const words = readWords(best?.words)
  if (words.length === 0) {
    throw new Error('Deepgram found no speech. Check that the voice track has audible dialogue.')
  }

  const text =
    typeof best?.transcript === 'string' && best.transcript.trim()
      ? best.transcript.trim()
      : words.map((word) => word.text).join(' ')
  const detected = best?.detected_language
  const metadata = payload && typeof payload === 'object' ? (payload as Record<string, unknown>).metadata : null
  const duration =
    metadata && typeof (metadata as Record<string, unknown>).duration === 'number'
      ? ((metadata as Record<string, unknown>).duration as number)
      : data.duration

  onProgress(`Transcribed ${words.length} words`)
  return {
    project: { ...project, updatedAt: Date.now() },
    data: {
      text,
      words,
      duration,
      language: typeof detected === 'string' ? detected : 'en',
      model,
    },
  }
}
