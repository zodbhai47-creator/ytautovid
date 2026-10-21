import type { VercelRequest, VercelResponse } from '@vercel/node'
import { noStore, requireAuth } from './_auth.js'
import { readJsonBody } from './_http.js'
import { readOverrides } from './_keys.js'
import { searchFootage } from './_footage.js'
import { clientIp, createRateLimiter } from './_rate-limit.js'

const limiter = createRateLimiter(90, 10 * 60 * 1000)
const ASPECTS = new Set(['16:9', '9:16', '1:1', '4:5'])

/**
 * POST /api/footage { queries, aspect } — searches the eight stock/archive
 * sources for one director beat. Every source is independent; the response
 * reports which ones answered and which failed.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  noStore(res)
  if (!requireAuth(req, res)) return

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (!limiter.take(clientIp(req))) {
    res.status(429).json({ error: 'Too many footage searches. Wait a minute and try again.' })
    return
  }

  const body = readJsonBody(req.body)
  if (!body) {
    res.status(400).json({ error: 'Expected a JSON request body.' })
    return
  }

  const queries = Array.isArray(body.queries)
    ? body.queries.filter((query): query is string => typeof query === 'string')
    : []
  if (queries.length === 0) {
    res.status(400).json({ error: 'At least one search query is required.' })
    return
  }

  const aspect = typeof body.aspect === 'string' && ASPECTS.has(body.aspect) ? body.aspect : '16:9'

  try {
    const result = await searchFootage(queries, aspect, readOverrides(req).values)
    res.status(200).json({ ok: true, ...result, aspect, searchedAt: Date.now() })
  } catch (error) {
    res.status(200).json({
      ok: false,
      error: error instanceof Error ? error.message : 'Footage search failed.',
      candidates: [],
      sources: [],
    })
  }
}
