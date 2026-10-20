import type { VercelRequest } from '@vercel/node'

interface Bucket {
  count: number
  resetAt: number
}

export interface RateLimiter {
  take(ip: string): boolean
}

export function clientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for']
  if (Array.isArray(forwarded)) return forwarded[0] ?? 'unknown'
  if (typeof forwarded === 'string') return forwarded.split(',')[0]?.trim() || 'unknown'
  return 'unknown'
}

/**
 * Fixed-window, in-memory limiter. Vercel may run several instances, so this is
 * a guardrail against accidental loops rather than a hard security boundary.
 */
export function createRateLimiter(max: number, windowMs: number): RateLimiter {
  const buckets = new Map<string, Bucket>()

  return {
    take(ip: string) {
      const now = Date.now()

      if (buckets.size > 500) {
        for (const [key, bucket] of buckets) {
          if (bucket.resetAt <= now) buckets.delete(key)
        }
      }

      const current = buckets.get(ip)
      if (!current || current.resetAt <= now) {
        buckets.set(ip, { count: 1, resetAt: now + windowMs })
        return true
      }
      if (current.count >= max) return false
      current.count += 1
      return true
    },
  }
}
