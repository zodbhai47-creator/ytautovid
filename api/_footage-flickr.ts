import { asArray, asRecord, endpoint, requestJson, UpstreamError } from './_http.js'
import type { ProviderConfig } from './_keys.js'
import { cleanText, httpUrl, type FootageCandidate, type SourceResult } from './_footage-types.js'

const FLICKR_LICENSES: Record<string, string> = {
  '1': 'CC BY-NC-SA',
  '2': 'CC BY-NC',
  '3': 'CC BY-NC-ND',
  '4': 'CC BY',
  '5': 'CC BY-SA',
  '6': 'CC BY-ND',
  '7': 'No known copyright',
  '8': 'US Government',
  '9': 'CC0',
  '10': 'Public Domain Mark',
}

export async function searchFlickr(
  config: ProviderConfig,
  queries: string[],
): Promise<SourceResult> {
  if (!config.key) return { candidates: [] }
  const key = config.key
  const candidates: FootageCandidate[] = []

  for (const [index, query] of queries.entries()) {
    const params = new URLSearchParams({
      method: 'flickr.photos.search',
      api_key: key,
      text: query,
      license: '1,2,3,4,5,6,7,9,10',
      per_page: '5',
      safe_search: '1',
      extras: 'url_sq,url_m,url_l,url_c,owner_name,license',
      format: 'json',
      nojsoncallback: '1',
    })
    const { data } = await requestJson(
      endpoint(config.baseUrl, `/?${params.toString()}`),
      { headers: { accept: 'application/json' } },
      { timeoutMs: 9_000, secrets: [key] },
    )
    if (asRecord(data)?.stat === 'fail') {
      throw new UpstreamError('Flickr rejected the search request.')
    }

    for (const entry of asArray(asRecord(asRecord(data)?.photos)?.photo)) {
      const item = asRecord(entry)
      const url = httpUrl(item?.url_l ?? item?.url_c ?? item?.url_m)
      const thumb = httpUrl(item?.url_m ?? item?.url_sq)
      const id = typeof item?.id === 'string' ? item.id : ''
      const owner = typeof item?.owner === 'string' ? item.owner : ''
      if (!item || !url || !thumb || !id) continue
      const licenseId = String(item.license ?? '')
      candidates.push({
        id: `flickr:${id}`,
        source: 'flickr',
        kind: 'image',
        title: cleanText(item.title) || query,
        author: cleanText(item.ownername) || 'Flickr contributor',
        license: FLICKR_LICENSES[licenseId] ?? 'Flickr Commons',
        licenseUrl: 'https://www.flickr.com/commons/usage/',
        pageUrl: owner ? `https://www.flickr.com/photos/${owner}/${id}` : 'https://www.flickr.com/',
        url,
        thumbUrl: thumb,
        width: typeof item.width_l === 'number' ? item.width_l : 0,
        height: typeof item.height_l === 'number' ? item.height_l : 0,
        queryRank: index,
      })
    }
  }

  return { candidates }
}
