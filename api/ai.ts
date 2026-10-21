import type { VercelRequest, VercelResponse } from '@vercel/node'
import { noStore, requireAuth } from './_auth.js'
import { parseEntries, runCascade, type CascadeInput } from './_cascade.js'
import { readJsonBody, UpstreamError } from './_http.js'
import { loadInlineImages } from './_images.js'
import { readOverrides } from './_keys.js'
import { clientIp, createRateLimiter } from './_rate-limit.js'

const limiter = createRateLimiter(50, 10 * 60 * 1000)

function stringValue(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function numberValue(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback
}

/**
 * POST /api/ai — runs one text or vision request through the configured
 * provider cascade. Provider failures come back as HTTP 200 with `ok:false`
 * so the caller can show every attempted model.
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
    res.status(429).json({ error: 'Too many AI requests. Wait a minute and try again.' })
    return
  }

  const body = readJsonBody(req.body)
  if (!body) {
    res.status(400).json({ error: 'Expected a JSON request body.' })
    return
  }

  const prompt = stringValue(body.prompt, 80_000)
  const system = stringValue(body.system, 20_000)
  if (!prompt) {
    res.status(400).json({ error: 'A prompt is required.' })
    return
  }

  const entries = parseEntries(body.cascade ?? body.entries)
  if (Array.isArray(body.cascade ?? body.entries) && entries.length === 0) {
    res.status(400).json({ error: 'No valid AI providers were supplied.' })
    return
  }

  const imageUrls = Array.isArray(body.imageUrls)
    ? body.imageUrls
        .filter((value): value is string => typeof value === 'string')
        .map((value) => value.trim())
        .filter(Boolean)
        .slice(0, 6)
    : []

  const loaded = await loadInlineImages(imageUrls)
  if (imageUrls.length > 0 && loaded.images.length === 0) {
    res.status(200).json({
      ok: false,
      error: loaded.failures[0] ?? 'Could not load any verification thumbnails.',
      attempts: [],
    })
    return
  }

  const input: CascadeInput = {
    system,
    prompt,
    images: loaded.images,
    json: body.json === true,
    maxTokens: Math.round(numberValue(body.maxTokens, 128, 8000, 2200)),
    temperature: numberValue(body.temperature, 0, 1, 0.4),
  }

  try {
    const outcome = await runCascade(entries, input, readOverrides(req).values)
    res.status(200).json({
      ...outcome,
      images: imageUrls.length > 0 ? { loaded: loaded.images.length, failed: loaded.failures.length } : undefined,
    })
  } catch (error) {
    const message =
      error instanceof UpstreamError
        ? `${error.message}${error.detail ? ` — ${error.detail}` : ''}`
        : error instanceof Error
          ? error.message
          : 'The AI request failed.'
    res.status(200).json({ ok: false, error: message, attempts: [] })
  }
}
