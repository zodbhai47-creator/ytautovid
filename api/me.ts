import type { VercelRequest, VercelResponse } from '@vercel/node'
import { noStore, requireAuth } from './_auth.js'

export default function handler(req: VercelRequest, res: VercelResponse) {
  noStore(res)

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (!requireAuth(req, res)) return
  res.status(200).json({ ok: true })
}
