import { asArray, asRecord, endpoint, requestJson, UpstreamError } from './_http.js'
import type { ModelInfo, TestOutcome } from './_ai-adapters.js'
import type { ProviderConfig } from './_keys.js'

function requireKey(config: ProviderConfig): string {
  if (!config.key) {
    throw new UpstreamError(
      `No API key for ${config.definition.label}. Paste one in Settings or set ${config.definition.keyEnv}.`,
    )
  }
  return config.key
}

function queryValue(value: string): string {
  return encodeURIComponent(value)
}

async function testDeepgram(config: ProviderConfig): Promise<TestOutcome> {
  const key = requireKey(config)
  const { data, ms } = await requestJson(
    endpoint(config.baseUrl, '/v1/projects'),
    { headers: { authorization: `Token ${key}`, accept: 'application/json' } },
    { secrets: [key] },
  )
  const projects = asArray(asRecord(data)?.projects)
  const name = asRecord(projects[0])?.name
  const label = typeof name === 'string' ? name : `${projects.length} project${projects.length === 1 ? '' : 's'}`
  return { detail: `Key accepted — ${label} visible`, latencyMs: ms }
}

async function testPexels(config: ProviderConfig): Promise<TestOutcome> {
  const key = requireKey(config)
  const { data, ms } = await requestJson(
    endpoint(config.baseUrl, '/v1/curated?per_page=1'),
    { headers: { authorization: key, accept: 'application/json' } },
    { secrets: [key] },
  )
  const photos = asArray(asRecord(data)?.photos)
  return {
    detail: photos.length > 0 ? 'Key accepted — curated feed reachable' : 'Key accepted — empty feed',
    latencyMs: ms,
  }
}

async function testPixabay(config: ProviderConfig): Promise<TestOutcome> {
  const key = requireKey(config)
  const query = `?key=${queryValue(key)}&q=sky&per_page=3&safesearch=true`
  const { data, ms } = await requestJson(
    endpoint(config.baseUrl, `/${query}`),
    { headers: { accept: 'application/json' } },
    { secrets: [key] },
  )
  const hits = asRecord(data)?.totalHits
  return {
    detail: typeof hits === 'number' ? `Key accepted — ${hits} results for "sky"` : 'Key accepted',
    latencyMs: ms,
  }
}

async function testFlickr(config: ProviderConfig): Promise<TestOutcome> {
  const key = requireKey(config)
  const query = `?method=flickr.test.echo&api_key=${queryValue(key)}&format=json&nojsoncallback=1`
  const { data, ms } = await requestJson(
    endpoint(config.baseUrl, `/${query}`),
    { headers: { accept: 'application/json' } },
    { secrets: [key] },
  )
  const stat = asRecord(data)?.stat
  if (stat !== 'ok') {
    throw new UpstreamError('Flickr rejected the key. Check that the key is active for this app.')
  }
  return { detail: 'Key accepted — Flickr API reachable', latencyMs: ms }
}

async function testNasa(config: ProviderConfig): Promise<TestOutcome> {
  const key = config.key ?? 'DEMO_KEY'
  const query = `?api_key=${queryValue(key)}`
  const { data, ms } = await requestJson(
    endpoint(config.baseUrl, `/planetary/apod${query}`),
    { headers: { accept: 'application/json' } },
    { secrets: [key] },
  )
  const title = asRecord(data)?.title
  const suffix = config.key ? 'Key accepted' : 'Demo key works — add NASA_API_KEY for higher limits'
  return {
    detail: typeof title === 'string' ? `${suffix} — ${title.slice(0, 60)}` : suffix,
    latencyMs: ms,
  }
}

const DEEPGRAM_MODELS: ModelInfo[] = [
  { id: 'nova-3', label: 'Nova 3', hint: 'Best accuracy' },
  { id: 'nova-2', label: 'Nova 2', hint: 'Balanced' },
  { id: 'enhanced', label: 'Enhanced', hint: 'Cheaper' },
  { id: 'base', label: 'Base', hint: 'Cheapest' },
]

export async function testMediaProvider(config: ProviderConfig): Promise<TestOutcome> {
  switch (config.definition.id) {
    case 'deepgram':
      return testDeepgram(config)
    case 'pexels':
      return testPexels(config)
    case 'pixabay':
      return testPixabay(config)
    case 'flickr':
      return testFlickr(config)
    case 'nasa':
      return testNasa(config)
    default:
      throw new UpstreamError(`${config.definition.label} is not a media provider.`)
  }
}

export function listMediaModels(config: ProviderConfig): ModelInfo[] {
  return config.definition.id === 'deepgram' ? DEEPGRAM_MODELS : []
}
