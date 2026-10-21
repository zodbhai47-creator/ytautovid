import type { VercelRequest, VercelResponse } from '@vercel/node'
import { noStore, requireAuth } from './_auth.js'
import { UpstreamError, readJsonBody } from './_http.js'
import { isProviderId, readOverrides, resolveProvider } from './_keys.js'
import { runProviderTest } from './_providers.js'
import { clientIp, createRateLimiter } from './_rate-limit.js'

const limiter = createRateLimiter(40, 10 * 60 * 1000)

/**
 * POST /api/test { id } — cheapest possible authenticated request to a provider.
 * Provider failures come back as HTTP 200 with `ok: false` so the UI can show
 * the explanation without treating it as a transport error.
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
    res.status(429).json({ error: 'Too many connection tests. Wait a minute and try again.' })
    return
  }

  const body = readJsonBody(req.body)
  const id = body?.id
  if (!isProviderId(id)) {
    res.status(400).json({ error: 'Unknown provider id.' })
    return
  }

  const overrides = readOverrides(req)
  if (overrides.error) {
    res.status(400).json({ error: overrides.error })
    return
  }

  const config = resolveProvider(id, overrides.values)
  if (config.configError) {
    res.status(400).json({ error: config.configError })
    return
  }

  if (config.definition.requiresKey && !config.key) {
    res.status(400).json({
      error: `No API key for ${config.definition.label}. Paste one in Settings or set ${config.definition.keyEnv}.`,
    })
    return
  }

  try {
    const outcome = await runProviderTest(config)
    res.status(200).json({
      ok: true,
      provider: id,
      latencyMs: outcome.latencyMs,
      detail: outcome.detail,
      keySource: config.keySource,
      baseSource: config.baseSource,
      testedAt: Date.now(),
    })
  } catch (error) {
    if (error instanceof UpstreamError) {
      res.status(200).json({
        ok: false,
        provider: id,
        error: error.message,
        detail: error.detail,
        status: error.status,
        testedAt: Date.now(),
      })
      return
    }

    res.status(200).json({
      ok: false,
      provider: id,
      error: 'Unexpected error while testing this provider.',
      testedAt: Date.now(),
    })
  }
}
