import { api } from '@/lib/api'
import type { CascadeChoice } from '@/lib/cascade'

export interface AiAttempt {
  provider: string
  model: string
  ok: boolean
  ms?: number
  error?: string
}

export interface AiRequestInput {
  system: string
  prompt: string
  json?: boolean
  imageUrls?: string[]
  cascade?: CascadeChoice[]
  maxTokens?: number
  temperature?: number
}

export interface AiSuccess {
  ok: true
  text: string
  json?: unknown
  provider: string
  model: string
  attempts: AiAttempt[]
  usage?: { input?: number; output?: number }
  images?: { loaded: number; failed: number }
}

export interface AiFailure {
  ok: false
  error: string
  attempts: AiAttempt[]
}

export type AiResult = AiSuccess | AiFailure

/** Same-origin call into the server-side model cascade. Keys never leave the server. */
export async function callAi(input: AiRequestInput): Promise<AiResult> {
  return api<AiResult>('/api/ai', {
    method: 'POST',
    body: JSON.stringify({
      system: input.system,
      prompt: input.prompt,
      json: input.json ?? false,
      imageUrls: input.imageUrls ?? [],
      cascade: input.cascade ?? [],
      maxTokens: input.maxTokens ?? 2200,
      temperature: input.temperature ?? 0.4,
    }),
  })
}

export function attemptSummary(attempts: AiAttempt[]): string {
  return attempts
    .map((attempt) => `${attempt.provider}/${attempt.model || 'default'}${attempt.ok ? ' ✓' : ' ✗'}`)
    .join(' · ')
    .slice(0, 400)
}
