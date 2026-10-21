import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  isConfigured,
  noStore,
  passwordMatches,
  setSessionCookie,
} from './_auth.js'

const WINDOW_MS = 10 * 60 * 1000
const MAX_ATTEMPTS = 10

interface Attempt {
  count: number
  resetAt: number
}

const attempts = new Map<string, Attempt>()

function clientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for']
  if (Array.isArray(forwarded)) return forwarded[0] ?? 'unknown'
  if (typeof forwarded === 'string') return forwarded.split(',')[0]?.trim() || 'unknown'
  return 'unknown'
}

function tooManyAttempts(ip: string): boolean {
  const now = Date.now()

  if (attempts.size > 500) {
    for (const [key, value] of attempts) {
      if (value.resetAt <= now) attempts.delete(key)
    }
  }

  const current = attempts.get(ip)
  if (!current || current.resetAt <= now) {
    attempts.set(ip, { count: 0, resetAt: now + WINDOW_MS })
    return false
  }
  return current.count >= MAX_ATTEMPTS
}

function recordFailure(ip: string): void {
  const current = attempts.get(ip)
  if (!current) {
    attempts.set(ip, { count: 1, resetAt: Date.now() + WINDOW_MS })
    return
  }
  current.count += 1
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  noStore(res)

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (!isConfigured()) {
    res.status(500).json({
      error:
        'Server is not configured. Add APP_PASSWORD and a 32+ character SESSION_SECRET to the environment.',
    })
    return
  }

  const ip = clientIp(req)
  if (tooManyAttempts(ip)) {
    res.status(429).json({ error: 'Too many attempts. Try again in a few minutes.' })
    return
  }

  let body: unknown = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      body = null
    }
  }

  const password =
    body && typeof body === 'object' && 'password' in body
      ? (body as { password?: unknown }).password
      : undefined

  if (typeof password !== 'string' || password.length === 0) {
    res.status(400).json({ error: 'Password is required.' })
    return
  }

  if (!passwordMatches(password)) {
    recordFailure(ip)
    res.status(401).json({ error: 'That password is not correct.' })
    return
  }

  attempts.delete(ip)
  if (!setSessionCookie(res)) {
    res.status(500).json({ error: 'Could not create a session. Check SESSION_SECRET.' })
    return
  }

  res.status(200).json({ ok: true })
}
