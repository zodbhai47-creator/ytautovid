import type { VercelRequest, VercelResponse } from '@vercel/node'
import { clearSessionCookie, noStore } from './_auth.js'

export default function handler(req: VercelRequest, res: VercelResponse) {
  noStore(res)

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  clearSessionCookie(res)
  res.status(200).json({ ok: true })
}
