import type { VercelRequest, VercelResponse } from '@vercel/node'
import { noStore, requireAuth } from './_auth.js'
import { UpstreamError, readJsonBody } from './_http.js'
import { isProviderId, readOverrides, resolveProvider } from './_keys.js'
import { listModels, providerSupportsModels } from './_providers.js'
import { clientIp, createRateLimiter } from './_rate-limit.js'

const limiter = createRateLimiter(80, 10 * 60 * 1000)

/**
 * POST /api/models { id } — normalized model list for a provider.
 * Media sources legitimately have no model list; they return `supported: false`.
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
    res.status(429).json({ error: 'Too many model lookups. Wait a minute and try again.' })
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
    res.status(200).json({ ok: false, provider: id, models: [], error: config.configError })
    return
  }

  if (!providerSupportsModels(config)) {
    res.status(200).json({ ok: true, provider: id, models: [], supported: false, cached: true })
    return
  }

  if (config.definition.requiresKey && !config.key) {
    res.status(200).json({
      ok: false,
      provider: id,
      models: [],
      error: `Add a key for ${config.definition.label} to list its models.`,
    })
    return
  }

  try {
    const result = await listModels(config)
    res.status(200).json({
      ok: true,
      provider: id,
      models: result.models,
      supported: true,
      cached: result.cached,
      fetchedAt: Date.now(),
    })
  } catch (error) {
    if (error instanceof UpstreamError) {
      res.status(200).json({
        ok: false,
        provider: id,
        models: [],
        error: error.message,
        detail: error.detail,
      })
      return
    }

    res.status(200).json({
      ok: false,
      provider: id,
      models: [],
      error: 'Unexpected error while listing models.',
    })
  }
}
