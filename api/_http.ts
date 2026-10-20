export interface JsonResponse {
  data: unknown
  status: number
  ms: number
}

export interface RequestOptions {
  timeoutMs?: number
  /** Values scrubbed from any provider-supplied error text. */
  secrets?: string[]
}

export class UpstreamError extends Error {
  readonly status?: number
  readonly detail?: string

  constructor(message: string, options: { status?: number; detail?: string } = {}) {
    super(message)
    this.name = 'UpstreamError'
    this.status = options.status
    this.detail = options.detail
  }
}

const DEFAULT_TIMEOUT_MS = 12_000

/**
 * Joins a base URL with an API path without duplicating a shared `/v1` segment,
 * so both `https://api.openai.com/v1` and a proxy root work unchanged.
 */
export function endpoint(baseUrl: string, path: string): string {
  const base = baseUrl.replace(/\/+$/, '')
  if (base.endsWith('/v1') && path.startsWith('/v1/')) return `${base}${path.slice(3)}`
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

export function redact(text: string, secrets: string[] = []): string {
  let output = text
  for (const secret of secrets) {
    if (!secret || secret.length < 4) continue
    output = output.split(secret).join('•••')
    const encoded = encodeURIComponent(secret)
    if (encoded !== secret) output = output.split(encoded).join('•••')
  }
  return output
}

function extractDetail(payload: unknown, secrets: string[]): string | undefined {
  let text: string | null = null

  if (typeof payload === 'string') {
    text = payload
  } else if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>
    const error = record.error
    if (typeof error === 'string') {
      text = error
    } else if (error && typeof error === 'object') {
      const message = (error as Record<string, unknown>).message
      if (typeof message === 'string') text = message
    }
    if (!text && typeof record.message === 'string') text = record.message
    if (!text && typeof record.detail === 'string') text = record.detail
  }

  if (!text) return undefined
  const cleaned = redact(text, secrets).replace(/\s+/g, ' ').trim().slice(0, 240)
  return cleaned || undefined
}

function friendlyStatus(status: number): string {
  if (status === 400) return 'The provider rejected the request (HTTP 400). Check the base URL and model id.'
  if (status === 401 || status === 403) return `The provider rejected the key (HTTP ${status}).`
  if (status === 404) return 'Endpoint not found (HTTP 404). Check the base URL.'
  if (status === 429) return 'Rate limited or out of quota (HTTP 429).'
  if (status >= 500) return `The provider is having trouble (HTTP ${status}). Try again shortly.`
  return `The provider returned HTTP ${status}.`
}

/**
 * Small JSON client used by every adapter: bounded timeout, JSON-or-text body,
 * friendly failure messages and secret scrubbing in one place.
 */
export async function requestJson(
  url: string,
  init: RequestInit,
  options: RequestOptions = {},
): Promise<JsonResponse> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const startedAt = Date.now()

  try {
    const response = await fetch(url, {
      ...init,
      cache: 'no-store',
      signal: controller.signal,
    })

    const text = await response.text()
    const ms = Date.now() - startedAt
    let data: unknown = null
    if (text) {
      try {
        data = JSON.parse(text)
      } catch {
        data = text
      }
    }

    if (!response.ok) {
      throw new UpstreamError(friendlyStatus(response.status), {
        status: response.status,
        detail: extractDetail(data, options.secrets ?? []),
      })
    }

    return { data, status: response.status, ms }
  } catch (error) {
    if (error instanceof UpstreamError) throw error
    if (error instanceof Error && error.name === 'AbortError') {
      throw new UpstreamError(`Timed out after ${Math.round(timeoutMs / 1000)}s.`)
    }
    throw new UpstreamError(`Could not reach ${hostOf(url)}. Check the network and base URL.`)
  } finally {
    clearTimeout(timer)
  }
}

function hostOf(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return 'the provider'
  }
}

export function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

/** Vercel hands back parsed objects in production and raw strings in tests. */
export function readJsonBody(body: unknown): Record<string, unknown> | null {
  let value = body
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value)
    } catch {
      return null
    }
  }
  return asRecord(value)
}
