import type { VercelRequest, VercelResponse } from '@vercel/node'
import { noStore, requireAuth } from './_auth.js'
import { asRecord, endpoint, requestJson, UpstreamError } from './_http.js'
import { readOverrides, resolveProvider } from './_keys.js'
import { clientIp, createRateLimiter } from './_rate-limit.js'

const limiter = createRateLimiter(30, 10 * 60 * 1000)
const TOKEN_TTL_SECONDS = 300

/**
 * POST /api/deepgram-token — exchanges the server-held Deepgram key for a
 * short-lived browser token. Audio then travels straight from the browser to
 * Deepgram, so a long voice track never hits Vercel's request body limit.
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
    res.status(429).json({ error: 'Too many transcription tokens. Wait a minute and try again.' })
    return
  }

  const config = resolveProvider('deepgram', readOverrides(req).values)
  if (config.configError) {
    res.status(200).json({ ok: false, error: config.configError })
    return
  }
  if (!config.key) {
    res.status(200).json({
      ok: false,
      error: 'No Deepgram key. Paste one in Settings → Providers or set DEEPGRAM_API_KEY.',
    })
    return
  }

  try {
    const { data } = await requestJson(
      endpoint(config.baseUrl, '/v1/auth/grant'),
      {
        method: 'POST',
        headers: {
          authorization: `Token ${config.key}`,
          'content-type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({ ttl_seconds: TOKEN_TTL_SECONDS }),
      },
      { timeoutMs: 15_000, secrets: [config.key] },
    )

    const record = asRecord(data)
    const token = typeof record?.access_token === 'string' ? record.access_token : ''
    if (!token) throw new UpstreamError('Deepgram did not return an access token.')

    res.status(200).json({
      ok: true,
      token,
      expiresIn: typeof record?.expires_in === 'number' ? record.expires_in : TOKEN_TTL_SECONDS,
      baseUrl: config.baseUrl,
    })
  } catch (error) {
    const message =
      error instanceof UpstreamError
        ? `${error.message}${error.detail ? ` — ${error.detail}` : ''}`
        : error instanceof Error
          ? error.message
          : 'Could not create a Deepgram token.'
    res.status(200).json({ ok: false, error: message })
  }
}
