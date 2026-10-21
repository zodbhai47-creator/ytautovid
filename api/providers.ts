import type { VercelRequest, VercelResponse } from '@vercel/node'
import { noStore, requireAuth } from './_auth.js'
import { describeProvider, PROVIDERS, readOverrides, resolveProvider } from './_keys.js'

/**
 * GET /api/providers — which providers this deployment can reach, from which
 * source, and with which effective base URL. Never returns key material.
 */
export default function handler(req: VercelRequest, res: VercelResponse) {
  noStore(res)
  if (!requireAuth(req, res)) return

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const overrides = readOverrides(req)
  if (overrides.error) {
    res.status(400).json({ error: overrides.error })
    return
  }

  const providers = PROVIDERS.map((definition) =>
    describeProvider(resolveProvider(definition.id, overrides.values)),
  )

  res.status(200).json({
    providers,
    allowHttpBaseUrls: process.env.AE_ALLOW_HTTP_BASE_URLS === '1',
    checkedAt: Date.now(),
  })
}
