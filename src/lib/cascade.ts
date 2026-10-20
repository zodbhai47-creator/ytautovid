import type { ProviderId } from '@/lib/providers'

export type AiProviderId = 'anthropic' | 'openai' | 'gemini'

export interface CascadeChoice {
  providerId: AiProviderId
  model: string
}

export const FALLBACK_CASCADE: CascadeChoice[] = [
  { providerId: 'anthropic', model: 'claude-opus-4-6' },
  { providerId: 'anthropic', model: 'claude-sonnet-4-6' },
  { providerId: 'anthropic', model: 'claude-haiku-4-5' },
  { providerId: 'gemini', model: 'gemini-2.5-pro' },
  { providerId: 'gemini', model: 'gemini-2.5-flash' },
  { providerId: 'openai', model: '' },
]

export const FALLBACK_VISION: CascadeChoice = {
  providerId: 'gemini',
  model: 'gemini-2.5-flash',
}

function isAiProvider(value: unknown): value is AiProviderId {
  return value === 'anthropic' || value === 'openai' || value === 'gemini'
}

function clean(value: unknown): CascadeChoice | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  if (!isAiProvider(record.providerId)) return null
  return {
    providerId: record.providerId,
    model: typeof record.model === 'string' ? record.model.trim().slice(0, 120) : '',
  }
}

/** Same localStorage contract the Settings cascade panel writes. */
export function readCascade(): CascadeChoice[] {
  if (typeof window === 'undefined') return FALLBACK_CASCADE
  try {
    const raw = window.localStorage.getItem('ae.cascade.v1')
    if (!raw) return FALLBACK_CASCADE
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return FALLBACK_CASCADE
    const entries = parsed.flatMap((item) => {
      if (!item || typeof item !== 'object') return []
      if ((item as Record<string, unknown>).enabled === false) return []
      const choice = clean(item)
      return choice ? [choice] : []
    })
    return entries.length > 0 ? entries.slice(0, 12) : FALLBACK_CASCADE
  } catch {
    return FALLBACK_CASCADE
  }
}

export function readVision(): CascadeChoice {
  if (typeof window === 'undefined') return FALLBACK_VISION
  try {
    const raw = window.localStorage.getItem('ae.vision.v1')
    if (!raw) return FALLBACK_VISION
    return clean(JSON.parse(raw)) ?? FALLBACK_VISION
  } catch {
    return FALLBACK_VISION
  }
}

export function visionCascade(): CascadeChoice[] {
  const seen = new Set<string>()
  return [readVision(), ...readCascade()].filter((entry) => {
    const key = `${entry.providerId}:${entry.model}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function providerName(id: ProviderId): string {
  if (id === 'anthropic') return 'Anthropic'
  if (id === 'openai') return 'OpenAI-compatible'
  if (id === 'gemini') return 'Gemini'
  return id
}
