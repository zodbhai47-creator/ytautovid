import { asArray, asRecord, endpoint, requestJson, UpstreamError } from './_http.js'
import type { ProviderConfig } from './_keys.js'
import {
  cleanText,
  httpUrl,
  orientationFor,
  type FootageCandidate,
  type SourceResult,
} from './_footage-types.js'

type Orientation = 'landscape' | 'portrait' | 'square'

function keyOf(config: ProviderConfig): string | null {
  return config.key
}

function safeKey(config: ProviderConfig): string {
  if (!config.key) throw new UpstreamError(`No ${config.definition.label} key.`)
  return config.key
}

function fitScore(width: number, height: number, orientation: Orientation): number {
  if (width < 560 || height < 560) return -1
  const landscape = width > height
  const portrait = height > width
  const match =
    orientation === 'landscape' ? landscape : orientation === 'portrait' ? portrait : width === height
  const pixels = Math.min(width, 1920) * Math.min(height, 1920)
  return (match ? 1_000_000 : 0) + pixels / 1000
}

async function pexelsPhotos(
  config: ProviderConfig,
  query: string,
  orientation: Orientation,
  queryRank: number,
): Promise<FootageCandidate[]> {
  const key = safeKey(config)
  const params = new URLSearchParams({ query, per_page: '4', orientation })
  const { data } = await requestJson(
    endpoint(config.baseUrl, `/v1/search?${params.toString()}`),
    { headers: { authorization: key, accept: 'application/json' } },
    { timeoutMs: 7_500, secrets: [key] },
  )

  return asArray(asRecord(data)?.photos).flatMap((entry) => {
    const item = asRecord(entry)
    const src = asRecord(item?.src)
    const url = httpUrl(src?.large2x ?? src?.large ?? src?.original)
    const thumb = httpUrl(src?.medium ?? src?.small)
    if (!item || !url || !thumb) return []
    const width = typeof item.width === 'number' ? item.width : 0
    const height = typeof item.height === 'number' ? item.height : 0
    return [
      {
        id: `pexels:photo:${String(item.id)}`,
        source: 'pexels' as const,
        kind: 'image' as const,
        title: cleanText(item.alt) || query,
        author: cleanText(asRecord(item.user)?.name) || 'Pexels contributor',
        license: 'Pexels License',
        licenseUrl: 'https://www.pexels.com/license/',
        pageUrl: httpUrl(item.url) ?? 'https://www.pexels.com/',
        url,
        thumbUrl: thumb,
        width,
        height,
        queryRank,
      },
    ]
  })
}

async function pexelsQuery(
  config: ProviderConfig,
  query: string,
  orientation: Orientation,
  queryRank: number,
): Promise<FootageCandidate[]> {
  const key = safeKey(config)
  const params = new URLSearchParams({ query, per_page: '5', orientation })
  const { data } = await requestJson(
    endpoint(config.baseUrl, `/videos/search?${params.toString()}`),
    { headers: { authorization: key, accept: 'application/json' } },
    { timeoutMs: 7_500, secrets: [key] },
  )

  const videos = asArray(asRecord(data)?.videos).flatMap((entry) => {
    const item = asRecord(entry)
    if (!item) return []
    const files = asArray(item.video_files).flatMap((file) => {
      const record = asRecord(file)
      const url = httpUrl(record?.link)
      const width = typeof record?.width === 'number' ? record.width : 0
      const height = typeof record?.height === 'number' ? record.height : 0
      const score = fitScore(width, height, orientation)
      if (!url || score < 0) return []
      const type = typeof record?.file_type === 'string' ? record.file_type : ''
      if (type && !type.includes('mp4')) return []
      return [{ url, width, height, score }]
    })
    files.sort((left, right) => right.score - left.score)
    const best = files[0]
    const thumb = httpUrl(item.image)
    const page = httpUrl(item.url)
    if (!best || !thumb || !page) return []
    return [
      {
        id: `pexels:video:${String(item.id)}`,
        source: 'pexels' as const,
        kind: 'video' as const,
        title: cleanText(item.alt) || query,
        author: cleanText(asRecord(item.user)?.name) || 'Pexels contributor',
        license: 'Pexels License',
        licenseUrl: 'https://www.pexels.com/license/',
        pageUrl: page,
        url: best.url,
        thumbUrl: thumb,
        width: best.width,
        height: best.height,
        duration: typeof item.duration === 'number' ? item.duration : undefined,
        queryRank,
      },
    ]
  })

  if (videos.length > 0) return videos
  return pexelsPhotos(config, query, orientation, queryRank)
}

export async function searchPexels(
  config: ProviderConfig,
  queries: string[],
  aspect: string,
): Promise<SourceResult> {
  if (!keyOf(config)) return { candidates: [] }
  const orientation = orientationFor(aspect) as Orientation
  const batches = await Promise.allSettled(
    queries.map((query, index) => pexelsQuery(config, query, orientation, index)),
  )
  return {
    candidates: batches.flatMap((batch) => (batch.status === 'fulfilled' ? batch.value : [])),
  }
}

function pixabayVideoUrl(videos: unknown, orientation: Orientation): { url: string; width: number; height: number; score: number } | null {
  const record = asRecord(videos)
  if (!record) return null
  const options = ['medium', 'large', 'small', 'tiny'].flatMap((size) => {
    const file = asRecord(record[size])
    const url = httpUrl(file?.url)
    const width = typeof file?.width === 'number' ? file.width : 0
    const height = typeof file?.height === 'number' ? file.height : 0
    const score = fitScore(width, height, orientation)
    if (!url || score < 0) return []
    return [{ url, width, height, score, size }]
  })
  options.sort((left, right) => right.score - left.score)
  return options[0] ?? null
}

async function pixabayPhotos(
  config: ProviderConfig,
  query: string,
  orientation: Orientation,
  queryRank: number,
): Promise<FootageCandidate[]> {
  const params = new URLSearchParams({
    key: safeKey(config),
    q: query,
    image_type: 'photo',
    orientation: orientation === 'landscape' ? 'horizontal' : orientation === 'portrait' ? 'vertical' : 'all',
    per_page: '4',
    safesearch: 'true',
  })
  const key = safeKey(config)
  const { data } = await requestJson(
    endpoint(config.baseUrl, `/?${params.toString()}`),
    { headers: { accept: 'application/json' } },
    { timeoutMs: 7_500, secrets: [key] },
  )
  return asArray(asRecord(data)?.hits).flatMap((entry) => {
    const item = asRecord(entry)
    const url = httpUrl(item?.largeImageURL ?? item?.webformatURL)
    const thumb = httpUrl(item?.previewURL ?? item?.webformatURL)
    const page = httpUrl(item?.pageURL)
    if (!item || !url || !thumb || !page) return []
    return [
      {
        id: `pixabay:photo:${String(item.id)}`,
        source: 'pixabay' as const,
        kind: 'image' as const,
        title: cleanText(item.tags) || query,
        author: cleanText(item.user) || 'Pixabay contributor',
        license: 'Pixabay License',
        licenseUrl: 'https://pixabay.com/service/license-summary/',
        pageUrl: page,
        url,
        thumbUrl: thumb,
        width: typeof item.imageWidth === 'number' ? item.imageWidth : 0,
        height: typeof item.imageHeight === 'number' ? item.imageHeight : 0,
        queryRank,
      },
    ]
  })
}

async function pixabayQuery(
  config: ProviderConfig,
  query: string,
  orientation: Orientation,
  queryRank: number,
): Promise<FootageCandidate[]> {
  const key = safeKey(config)
  const params = new URLSearchParams({
    key,
    q: query,
    video_type: 'film',
    per_page: '5',
    safesearch: 'true',
  })
  if (orientation !== 'square') params.set('orientation', orientation === 'landscape' ? 'horizontal' : 'vertical')

  const { data } = await requestJson(
    endpoint(config.baseUrl, `/?${params.toString()}`),
    { headers: { accept: 'application/json' } },
    { timeoutMs: 7_500, secrets: [key] },
  )

  const videos = asArray(asRecord(data)?.hits).flatMap((entry) => {
    const item = asRecord(entry)
    const best = pixabayVideoUrl(item?.videos, orientation)
    const page = httpUrl(item?.pageURL)
    if (!item || !best || !page) return []
    const files = asRecord(item.videos)
    const thumb =
      httpUrl(asRecord(files?.medium)?.thumbnail) ??
      httpUrl(asRecord(files?.small)?.thumbnail) ??
      httpUrl(asRecord(files?.large)?.thumbnail)
    if (!thumb) return []
    return [
      {
        id: `pixabay:video:${String(item.id)}`,
        source: 'pixabay' as const,
        kind: 'video' as const,
        title: cleanText(item.tags) || query,
        author: cleanText(item.user) || 'Pixabay contributor',
        license: 'Pixabay License',
        licenseUrl: 'https://pixabay.com/service/license-summary/',
        pageUrl: page,
        url: best.url,
        thumbUrl: thumb,
        width: best.width,
        height: best.height,
        duration: typeof item.duration === 'number' ? item.duration : undefined,
        queryRank,
      },
    ]
  })

  if (videos.length > 0) return videos
  return pixabayPhotos(config, query, orientation, queryRank)
}

export async function searchPixabay(
  config: ProviderConfig,
  queries: string[],
  aspect: string,
): Promise<SourceResult> {
  if (!keyOf(config)) return { candidates: [] }
  const orientation = orientationFor(aspect) as Orientation
  const batches = await Promise.allSettled(
    queries.map((query, index) => pixabayQuery(config, query, orientation, index)),
  )
  return {
    candidates: batches.flatMap((batch) => (batch.status === 'fulfilled' ? batch.value : [])),
  }
}
