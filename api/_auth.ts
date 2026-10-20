import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import type { VercelRequest, VercelResponse } from '@vercel/node'

export const SESSION_COOKIE = 'ae_session'
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30

function getSecret(): string | null {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 24) return null
  return secret
}

export function hasSessionSecret(): boolean {
  return getSecret() !== null
}

function signature(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

export function passwordMatches(candidate: string): boolean {
  const expected = process.env.APP_PASSWORD
  if (!expected) return false
  const left = createHash('sha256').update(candidate).digest()
  const right = createHash('sha256').update(expected).digest()
  return timingSafeEqual(left, right)
}

export function isConfigured(): boolean {
  return Boolean(process.env.APP_PASSWORD) && hasSessionSecret()
}

function cookieAttributes(): string {
  // Secure is required in production, but left off on `vercel dev` so localhost can store it.
  const secure = process.env.VERCEL === '1' && process.env.VERCEL_ENV !== 'development'
  return `Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_MAX_AGE_SECONDS}${secure ? '; Secure' : ''}`
}

export function setSessionCookie(res: VercelResponse): boolean {
  const secret = getSecret()
  if (!secret) return false
  const expiresAt = Date.now() + SESSION_MAX_AGE_SECONDS * 1000
  const payload = String(expiresAt)
  const value = `${payload}.${signature(payload, secret)}`
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${value}; ${cookieAttributes()}`)
  return true
}

export function clearSessionCookie(res: VercelResponse): void {
  const secure = process.env.VERCEL === '1' && process.env.VERCEL_ENV !== 'development'
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? '; Secure' : ''}`,
  )
}

export function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null
  for (const part of header.split(';')) {
    const separator = part.indexOf('=')
    if (separator === -1) continue
    const key = part.slice(0, separator).trim()
    if (key !== name) continue
    try {
      return decodeURIComponent(part.slice(separator + 1).trim())
    } catch {
      return part.slice(separator + 1).trim()
    }
  }
  return null
}

export function verifySessionValue(value: string | null): boolean {
  const secret = getSecret()
  if (!secret || !value) return false

  const separator = value.lastIndexOf('.')
  if (separator <= 0) return false

  const payload = value.slice(0, separator)
  const provided = value.slice(separator + 1)
  const expiresAt = Number(payload)
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return false

  return safeEqual(provided, signature(payload, secret))
}

/**
 * Guard for every non-public /api function.
 * Returns false and writes a 401 when the signed session cookie is missing or invalid.
 */
export function requireAuth(req: VercelRequest, res: VercelResponse): boolean {
  const session = readCookie(req.headers.cookie, SESSION_COOKIE)
  if (verifySessionValue(session)) return true

  res.setHeader('Cache-Control', 'no-store')
  res.status(401).json({ error: 'Unauthorized' })
  return false
}

export function noStore(res: VercelResponse): void {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
}
