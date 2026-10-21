import { lookup } from 'node:dns/promises'
import { UpstreamError } from './_http.js'

export interface InlineImage {
  mediaType: string
  data: string
}

const MAX_IMAGES = 6
const MAX_BYTES = 3 * 1024 * 1024
const MAX_TOTAL_BYTES = 9 * 1024 * 1024

function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return true
  if (host === '::' || host === '::1' || host === '0:0:0:0:0:0:0:1') return true
  if (host.startsWith('::ffff:')) return isPrivateHost(host.slice(7))
  if (/^(fc|fd|fe80):/i.test(host)) return true

  const parts = host.split('.')
  if (parts.length !== 4 || parts.some((part) => !/^\d+$/.test(part))) return false
  const octets = parts.map(Number)
  if (octets.some((octet) => octet < 0 || octet > 255)) return true
  const [a = 0, b = 0] = octets
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  )
}

function normalizeMediaType(value: string): string | null {
  const type = value.split(';')[0]?.trim().toLowerCase() ?? ''
  if (type === 'image/jpeg' || type === 'image/png' || type === 'image/webp') return type
  return null
}

function parseDataUrl(value: string): InlineImage | null {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([a-z0-9+/=\s]+)$/i.exec(value)
  if (!match?.[1] || !match[2]) return null
  const data = match[2].replace(/\s+/g, '')
  if (Buffer.byteLength(data, 'base64') > MAX_BYTES) return null
  return { mediaType: match[1].toLowerCase(), data }
}

async function readCapped(response: Response): Promise<Buffer> {
  const declared = Number(response.headers.get('content-length') ?? '0')
  if (declared > MAX_BYTES) throw new UpstreamError('A verification thumbnail is larger than 3 MB.')

  if (!response.body) return Buffer.from(await response.arrayBuffer())
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (!value) continue
    total += value.byteLength
    if (total > MAX_BYTES) {
      await reader.cancel()
      throw new UpstreamError('A verification thumbnail is larger than 3 MB.')
    }
    chunks.push(value)
  }

  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)))
}

async function assertPublicHost(url: URL): Promise<void> {
  const hostname = url.hostname.replace(/^\[|\]$/g, '')
  try {
    const addresses = await lookup(hostname, { all: true, verbatim: true })
    if (addresses.length === 0 || addresses.some((entry) => isPrivateHost(entry.address))) {
      throw new UpstreamError('Verification thumbnails must be public URLs.')
    }
  } catch (error) {
    if (error instanceof UpstreamError) throw error
    throw new UpstreamError('Could not resolve a verification thumbnail host.')
  }
}

async function fetchImage(raw: string, signal: AbortSignal): Promise<InlineImage> {
  const dataImage = parseDataUrl(raw)
  if (dataImage) return dataImage

  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new UpstreamError('A verification thumbnail URL is invalid.')
  }

  const allowHttp = process.env.AE_ALLOW_HTTP_BASE_URLS === '1'
  const allowPrivate = process.env.AE_ALLOW_PRIVATE_IMAGES === '1'
  if (url.protocol !== 'https:' && !(allowHttp && url.protocol === 'http:')) {
    throw new UpstreamError('Verification thumbnails must use HTTPS.')
  }
  if (url.username || url.password || (!allowPrivate && isPrivateHost(url.hostname))) {
    throw new UpstreamError('Verification thumbnails must be public URLs.')
  }
  if (!allowPrivate) await assertPublicHost(url)

  const response = await fetch(url, {
    signal,
    redirect: 'error',
    cache: 'no-store',
    headers: { accept: 'image/jpeg,image/png,image/webp' },
  })

  if (!response.ok) throw new UpstreamError(`Thumbnail returned HTTP ${response.status}.`)
  const mediaType = normalizeMediaType(response.headers.get('content-type') ?? '')
  if (!mediaType) throw new UpstreamError('A verification thumbnail was not a JPEG, PNG or WebP image.')

  const buffer = await readCapped(response)
  return { mediaType, data: buffer.toString('base64') }
}

/**
 * Turns up to six public thumbnail URLs into inline images for a vision model.
 * Size, scheme and host checks keep this from becoming a generic URL fetcher.
 */
export async function loadInlineImages(urls: string[]): Promise<{
  images: InlineImage[]
  failures: string[]
}> {
  const unique = [...new Set(urls.filter((value) => typeof value === 'string' && value.trim()))].slice(
    0,
    MAX_IMAGES,
  )
  if (unique.length === 0) return { images: [], failures: [] }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15_000)
  try {
    const settled = await Promise.allSettled(unique.map((url) => fetchImage(url, controller.signal)))
    const images: InlineImage[] = []
    const failures: string[] = []
    let total = 0

    for (const result of settled) {
      if (result.status === 'rejected') {
        failures.push(result.reason instanceof Error ? result.reason.message : 'Thumbnail failed.')
        continue
      }
      const size = Buffer.byteLength(result.value.data, 'base64')
      if (total + size > MAX_TOTAL_BYTES) {
        failures.push('Thumbnail set exceeded 9 MB.')
        continue
      }
      total += size
      images.push(result.value)
    }

    return { images, failures }
  } finally {
    clearTimeout(timer)
  }
}
