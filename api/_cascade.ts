import { defaultModel, generateText } from './_ai-generate.js'
import { UpstreamError } from './_http.js'
import type { InlineImage } from './_images.js'
import { isProviderId, resolveProvider, type ProviderId } from './_keys.js'

export interface CascadeEntryInput {
  providerId: ProviderId
  model: string
}

export interface CascadeAttempt {
  provider: string
  model: string
  ok: boolean
  ms?: number
  error?: string
}

export interface CascadeInput {
  system: string
  prompt: string
  images: InlineImage[]
  json: boolean
  maxTokens: number
  temperature: number
}

export interface CascadeOutcome {
  ok: boolean
  text?: string
  json?: unknown
  provider?: string
  model?: string
  usage?: { input?: number; output?: number }
  attempts: CascadeAttempt[]
  error?: string
}

export const DEFAULT_CASCADE: CascadeEntryInput[] = [
  { providerId: 'anthropic', model: 'claude-opus-4-6' },
  { providerId: 'anthropic', model: 'claude-sonnet-4-6' },
  { providerId: 'anthropic', model: 'claude-haiku-4-5' },
  { providerId: 'gemini', model: 'gemini-2.5-pro' },
  { providerId: 'gemini', model: 'gemini-2.5-flash' },
  { providerId: 'openai', model: '' },
]

export function parseEntries(value: unknown): CascadeEntryInput[] {
  if (!Array.isArray(value)) return []
  const entries: CascadeEntryInput[] = []
  const seen = new Set<string>()

  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const providerId = record.providerId
    if (!isProviderId(providerId) || !['anthropic', 'openai', 'gemini'].includes(providerId)) continue
    if (record.enabled === false) continue
    const model = typeof record.model === 'string' ? record.model.trim().slice(0, 120) : ''
    const key = `${providerId}:${model}`
    if (seen.has(key)) continue
    seen.add(key)
    entries.push({ providerId, model })
    if (entries.length >= 12) break
  }

  return entries
}

/** Strips Markdown fences and grabs the outermost JSON object or array. */
export function parseJsonLoose(text: string): unknown {
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  try {
    return JSON.parse(trimmed)
  } catch {
    // Models sometimes narrate before the JSON. Try the first balanced value.
  }

  const firstObject = trimmed.indexOf('{')
  const firstArray = trimmed.indexOf('[')
  const start =
    firstObject === -1
      ? firstArray
      : firstArray === -1
        ? firstObject
        : Math.min(firstObject, firstArray)
  if (start === -1) return null

  const opener = trimmed[start]
  const closer = opener === '{' ? '}' : ']'
  let depth = 0
  let inString = false
  let escaped = false

  for (let index = start; index < trimmed.length; index += 1) {
    const char = trimmed[index]
    if (inString) {
      if (escaped) escaped = false
      else if (char === '\\') escaped = true
      else if (char === '"') inString = false
      continue
    }
    if (char === '"') {
      inString = true
      continue
    }
    if (char === opener) depth += 1
    if (char === closer) {
      depth -= 1
      if (depth === 0) {
        try {
          return JSON.parse(trimmed.slice(start, index + 1))
        } catch {
          return null
        }
      }
    }
  }

  return null
}

function describe(error: unknown): string {
  if (error instanceof UpstreamError) {
    const message = String(error.message)
    const detail = error.detail ? String(error.detail) : ''
    return `${message}${detail ? ` — ${detail}` : ''}`.slice(0, 260)
  }
  if (error instanceof Error) return String(error.message).slice(0, 260)
  return 'Provider failed.'
}

function isTimeout(error: unknown): boolean {
  return error instanceof Error && /timed out/i.test(error.message)
}

export async function runCascade(
  requested: CascadeEntryInput[],
  input: CascadeInput,
  overrides: Record<string, string>,
): Promise<CascadeOutcome> {
  const entries = requested.length > 0 ? requested : DEFAULT_CASCADE
  const attempts: CascadeAttempt[] = []
  let lastError = ''

  for (const entry of entries) {
    const config = resolveProvider(entry.providerId, overrides)
    if (config.configError) {
      attempts.push({ provider: entry.providerId, model: entry.model, ok: false, error: config.configError })
      lastError = config.configError
      continue
    }

    // A model saved on the provider card is deliberate: it wins over every
    // cascade entry for that provider. An empty cascade entry uses the provider
    // default instead.
    const providerModel =
      config.modelSource === 'override' || config.modelSource === 'env' ? config.model : null
    const model = providerModel || entry.model || defaultModel(config)
    if (!model) {
      const error = `${config.definition.label} needs a model id in Settings.`
      attempts.push({ provider: entry.providerId, model: '', ok: false, error })
      lastError = error
      continue
    }

    let tries = 0
    while (tries < 2) {
      tries += 1
      const startedAt = Date.now()
      try {
        const outcome = await generateText(config, model, input)
        const parsed = input.json ? parseJsonLoose(outcome.text) : null
        if (input.json && parsed === null) {
          throw new UpstreamError('The model returned text that was not valid JSON.')
        }
        attempts.push({
          provider: entry.providerId,
          model,
          ok: true,
          ms: Date.now() - startedAt,
        })
        return {
          ok: true,
          text: outcome.text,
          json: parsed ?? undefined,
          provider: entry.providerId,
          model,
          usage: outcome.usage,
          attempts,
        }
      } catch (error) {
        const retry = isTimeout(error) && tries === 1
        if (retry) continue
        lastError = describe(error)
        attempts.push({
          provider: entry.providerId,
          model,
          ok: false,
          ms: Date.now() - startedAt,
          error: lastError,
        })
        break
      }
    }
  }

  return {
    ok: false,
    attempts,
    error:
      lastError ||
      'No AI provider is configured. Add an Anthropic, Gemini or OpenAI-compatible key in Settings.',
  }
}
