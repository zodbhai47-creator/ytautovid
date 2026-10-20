export type FootageSource =
  | 'pexels'
  | 'pixabay'
  | 'wikimedia'
  | 'nasa'
  | 'archive'
  | 'loc'
  | 'openverse'
  | 'flickr'

export interface FootageCandidate {
  id: string
  source: FootageSource
  kind: 'video' | 'image'
  title: string
  author: string
  license: string
  licenseUrl?: string
  pageUrl: string
  url: string
  thumbUrl: string
  width: number
  height: number
  duration?: number
  queryRank: number
}

export interface SourceResult {
  candidates: FootageCandidate[]
  error?: string
}

export function cleanText(value: unknown, max = 160): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

export function httpUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    return url.toString()
  } catch {
    return null
  }
}

export function orientationFor(aspect: string): 'landscape' | 'portrait' | 'square' {
  if (aspect === '9:16' || aspect === '4:5') return 'portrait'
  if (aspect === '1:1') return 'square'
  return 'landscape'
}

export function dimensionFit(width: number, height: number, aspect: string): number {
  if (!width || !height) return 0
  const target = aspect === '9:16' ? 9 / 16 : aspect === '4:5' ? 4 / 5 : aspect === '1:1' ? 1 : 16 / 9
  const ratio = width / height
  return Math.min(ratio, target) / Math.max(ratio, target)
}
