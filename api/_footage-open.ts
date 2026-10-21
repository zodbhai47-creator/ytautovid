import { asArray, asRecord, requestJson } from './_http.js'
import { checkBaseUrl } from './_keys.js'
import { cleanText, httpUrl, type FootageCandidate, type SourceResult } from './_footage-types.js'

function sourceBase(envName: string, fallback: string): string {
  const raw = process.env[envName]?.trim() || fallback
  const checked = checkBaseUrl(raw)
  return checked.url ?? fallback
}

function credit(value: unknown, fallback: string): string {
  return cleanText(value) || fallback
}

function licenseValue(meta: Record<string, unknown> | null, key: string): string {
  const entry = asRecord(meta?.[key])
  return cleanText(entry?.value)
}

/** All three director queries run at once so one slow query cannot eat the source budget. */
async function parallelQueries(
  queries: string[],
  worker: (query: string, queryRank: number) => Promise<FootageCandidate[]>,
): Promise<FootageCandidate[]> {
  const batches = await Promise.allSettled(queries.map((query, index) => worker(query, index)))
  return batches.flatMap((batch) => (batch.status === 'fulfilled' ? batch.value : []))
}

async function searchOpenverseQuery(
  base: string,
  query: string,
  queryRank: number,
): Promise<FootageCandidate[]> {
  const params = new URLSearchParams({
    q: query,
    page_size: '5',
    license_type: 'commercial,modification',
    mature: 'false',
  })
  const { data } = await requestJson(
    `${base}/v1/images/?${params.toString()}`,
    { headers: { accept: 'application/json' } },
    { timeoutMs: 7_500 },
  )

  return asArray(asRecord(data)?.results).flatMap((entry) => {
    const item = asRecord(entry)
    const url = httpUrl(item?.url)
    const thumb = httpUrl(item?.thumbnail)
    const page = httpUrl(item?.foreign_landing_url)
    if (!item || !url || !thumb || !page) return []
    const license = cleanText(item.license)
    const version = cleanText(item.license_version)
    return [
      {
        id: `openverse:${String(item.id)}`,
        source: 'openverse' as const,
        kind: 'image' as const,
        title: cleanText(item.title) || query,
        author: credit(item.creator, 'Openverse contributor'),
        license: `${license.toUpperCase() || 'CC'}${version ? ` ${version}` : ''}`,
        licenseUrl: httpUrl(item.license_url) ?? undefined,
        pageUrl: page,
        url,
        thumbUrl: thumb,
        width: typeof item.width === 'number' ? item.width : 0,
        height: typeof item.height === 'number' ? item.height : 0,
        queryRank,
      },
    ]
  })
}

export async function searchOpenverse(queries: string[]): Promise<SourceResult> {
  const base = sourceBase('OPENVERSE_BASE_URL', 'https://api.openverse.org')
  const candidates = await parallelQueries(queries, (query, index) =>
    searchOpenverseQuery(base, query, index),
  )
  return { candidates }
}

async function searchWikimediaQuery(
  base: string,
  query: string,
  queryRank: number,
): Promise<FootageCandidate[]> {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    generator: 'search',
    gsrsearch: `${query} filetype:bitmap`,
    gsrnamespace: '6',
    gsrlimit: '5',
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '480',
  })
  const { data } = await requestJson(
    `${base}/w/api.php?${params.toString()}`,
    { headers: { accept: 'application/json' } },
    { timeoutMs: 7_500 },
  )

  const candidates: FootageCandidate[] = []
  for (const entry of asArray(asRecord(asRecord(data)?.query)?.pages)) {
    const item = asRecord(entry)
    const info = asRecord(asArray(item?.imageinfo)[0])
    const meta = asRecord(info?.extmetadata)
    const url = httpUrl(info?.url)
    const thumb = httpUrl(info?.thumburl) ?? url
    const page = httpUrl(info?.descriptionurl)
    const mime = typeof info?.mime === 'string' ? info.mime : ''
    if (!item || !url || !thumb || !page || !mime.startsWith('image/')) continue
    const title = cleanText(item.title).replace(/^File:\s*/i, '') || query
    candidates.push({
      id: `wikimedia:${String(item.pageid)}`,
      source: 'wikimedia',
      kind: 'image',
      title,
      author: credit(licenseValue(meta, 'Artist'), 'Wikimedia Commons contributor'),
      license: licenseValue(meta, 'LicenseShortName') || 'Wikimedia Commons',
      licenseUrl: httpUrl(licenseValue(meta, 'LicenseUrl')) ?? undefined,
      pageUrl: page,
      url,
      thumbUrl: thumb,
      width: typeof info?.width === 'number' ? info.width : 0,
      height: typeof info?.height === 'number' ? info.height : 0,
      queryRank,
    })
  }
  return candidates
}

export async function searchWikimedia(queries: string[]): Promise<SourceResult> {
  const base = sourceBase('WIKIMEDIA_BASE_URL', 'https://commons.wikimedia.org')
  const candidates = await parallelQueries(queries, (query, index) =>
    searchWikimediaQuery(base, query, index),
  )
  return { candidates }
}

async function searchNasaQuery(
  base: string,
  query: string,
  queryRank: number,
  key?: string,
): Promise<FootageCandidate[]> {
  const params = new URLSearchParams({
    q: query,
    media_type: 'image',
    page_size: '5',
  })
  if (key) params.set('api_key', key)
  const { data } = await requestJson(
    `${base}/search?${params.toString()}`,
    { headers: { accept: 'application/json' } },
    { timeoutMs: 7_500, secrets: key ? [key] : [] },
  )

  const candidates: FootageCandidate[] = []
  for (const entry of asArray(asRecord(asRecord(asRecord(data)?.collection)?.items))) {
    const item = asRecord(entry)
    const info = asRecord(asArray(item?.data)[0])
    if (!item || !info) continue
    const links = asArray(item.links)
    const canonical = links.find((link) => asRecord(link)?.rel === 'canonical')
    const preview = links.find((link) => asRecord(link)?.rel === 'preview')
    const url = httpUrl(asRecord(canonical)?.href)
    const thumb = httpUrl(asRecord(preview)?.href) ?? url
    const nasaId = cleanText(info.nasa_id)
    if (!url || !thumb || !nasaId) continue
    candidates.push({
      id: `nasa:${nasaId}`,
      source: 'nasa',
      kind: 'image',
      title: cleanText(info.title) || query,
      author: credit(info.photographer ?? info.creator ?? info.center, 'NASA'),
      license: 'Public domain (NASA)',
      licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
      pageUrl: `https://images.nasa.gov/details-${encodeURIComponent(nasaId)}`,
      url,
      thumbUrl: thumb,
      width: 0,
      height: 0,
      queryRank,
    })
  }
  return candidates
}

export async function searchNasa(
  queries: string[],
  apiKey?: string,
  configuredBase?: string,
): Promise<SourceResult> {
  const base = configuredBase || sourceBase('NASA_BASE_URL', 'https://images-api.nasa.gov')
  const key = apiKey?.trim() || process.env.NASA_API_KEY?.trim()
  const candidates = await parallelQueries(queries, (query, index) =>
    searchNasaQuery(base, query, index, key),
  )
  return { candidates }
}

async function searchArchiveQuery(
  base: string,
  query: string,
  queryRank: number,
): Promise<FootageCandidate[]> {
  const params = new URLSearchParams({
    q: `${query} AND mediatype:(image OR movies)`,
    rows: '5',
    page: '1',
    output: 'json',
  })
  for (const field of ['identifier', 'title', 'creator', 'licenseurl', 'description']) {
    params.append('fl[]', field)
  }
  const { data } = await requestJson(
    `${base}/advancedsearch.php?${params.toString()}`,
    { headers: { accept: 'application/json' } },
    { timeoutMs: 7_500 },
  )

  const candidates: FootageCandidate[] = []
  for (const entry of asArray(asRecord(asRecord(data)?.response)?.docs)) {
    const item = asRecord(entry)
    const identifier = cleanText(item?.identifier, 120)
    if (!item || !identifier) continue
    const thumb = `${base}/services/img/${encodeURIComponent(identifier)}`
    const license = cleanText(item.licenseurl)
    candidates.push({
      id: `archive:${identifier}`,
      source: 'archive',
      kind: 'image',
      title: cleanText(item.title) || query,
      author: credit(item.creator, 'Internet Archive contributor'),
      license: license ? 'See license' : 'Public domain / archive',
      licenseUrl: httpUrl(license) ?? undefined,
      pageUrl: `https://archive.org/details/${encodeURIComponent(identifier)}`,
      url: thumb,
      thumbUrl: thumb,
      width: 640,
      height: 360,
      queryRank,
    })
  }
  return candidates
}

export async function searchArchive(queries: string[]): Promise<SourceResult> {
  const base = sourceBase('ARCHIVE_BASE_URL', 'https://archive.org')
  const candidates = await parallelQueries(queries, (query, index) =>
    searchArchiveQuery(base, query, index),
  )
  return { candidates }
}

async function searchLocQuery(
  base: string,
  query: string,
  queryRank: number,
): Promise<FootageCandidate[]> {
  const params = new URLSearchParams({ q: query, fo: 'json', c: '5' })
  const { data } = await requestJson(
    `${base}/photos/?${params.toString()}`,
    { headers: { accept: 'application/json' } },
    { timeoutMs: 7_500 },
  )

  const candidates: FootageCandidate[] = []
  for (const entry of asArray(asRecord(data)?.results)) {
    const item = asRecord(entry)
    if (!item) continue
    const imageValue = Array.isArray(item.image_url) ? item.image_url[0] : item.image_url
    const url = httpUrl(imageValue)
    const id = cleanText(item.id, 120)
    if (!url || !id) continue
    const contributor = Array.isArray(item.contributor) ? item.contributor[0] : item.contributor
    candidates.push({
      id: `loc:${id}`,
      source: 'loc',
      kind: 'image',
      title: cleanText(item.title) || query,
      author: credit(contributor, 'Library of Congress'),
      license: 'No known restrictions',
      licenseUrl: 'https://www.loc.gov/legal/',
      pageUrl: `https://www.loc.gov/item/${encodeURIComponent(id)}/`,
      url,
      thumbUrl: url,
      width: 0,
      height: 0,
      queryRank,
    })
  }
  return candidates
}

export async function searchLoc(queries: string[]): Promise<SourceResult> {
  const base = sourceBase('LOC_BASE_URL', 'https://www.loc.gov')
  const candidates = await parallelQueries(queries, (query, index) =>
    searchLocQuery(base, query, index),
  )
  return { candidates }
}
