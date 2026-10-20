import { overrideHeader } from './keys'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function errorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === 'object' && 'error' in payload) {
    const value = (payload as { error: unknown }).error
    if (typeof value === 'string' && value.trim()) return value
  }
  if (typeof payload === 'string' && payload.trim() && !payload.includes('<')) {
    return payload.slice(0, 300)
  }
  return fallback
}

/**
 * JSON fetch wrapper for the same-origin /api functions.
 * Always sends cookies and never caches — auth state must stay fresh.
 */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  // Key overrides ride along on every same-origin call; the deployed app is HTTPS-only.
  for (const [name, value] of Object.entries(overrideHeader())) {
    if (!headers.has(name)) headers.set(name, value)
  }

  const response = await fetch(path, {
    credentials: 'same-origin',
    cache: 'no-store',
    ...init,
    headers,
  })

  const contentType = response.headers.get('content-type') ?? ''
  const payload: unknown = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => '')

  if (!response.ok) {
    throw new ApiError(response.status, errorMessage(payload, `Request failed (${response.status})`))
  }

  return payload as T
}
