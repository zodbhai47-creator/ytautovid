import { createHash } from 'node:crypto'
import { listAiModels, testAiProvider, type ModelInfo, type TestOutcome } from './_ai-adapters.js'
import { listMediaModels, testMediaProvider } from './_media-adapters.js'
import type { ProviderConfig } from './_keys.js'

const CACHE_TTL_MS = 5 * 60 * 1000
const CACHE_LIMIT = 32

interface CacheEntry {
  expiresAt: number
  models: ModelInfo[]
}

const cache = new Map<string, CacheEntry>()

export function providerSupportsModels(config: ProviderConfig): boolean {
  return config.definition.kind === 'ai' || config.definition.id === 'deepgram'
}

export async function runProviderTest(config: ProviderConfig): Promise<TestOutcome> {
  return config.definition.kind === 'ai'
    ? testAiProvider(config)
    : testMediaProvider(config)
}

function cacheKey(config: ProviderConfig): string {
  const fingerprint = config.key
    ? createHash('sha256').update(config.key).digest('hex').slice(0, 12)
    : 'none'
  return `${config.definition.id}:${config.baseUrl}:${fingerprint}`
}

/**
 * Lists models with a short shared cache. Keyed by provider, base URL and a key
 * fingerprint so swapping any of the three always re-fetches.
 */
export async function listModels(config: ProviderConfig): Promise<{ models: ModelInfo[]; cached: boolean }> {
  if (!providerSupportsModels(config)) return { models: [], cached: true }

  if (config.definition.kind !== 'ai') {
    return { models: listMediaModels(config), cached: true }
  }

  const key = cacheKey(config)
  const hit = cache.get(key)
  if (hit && hit.expiresAt > Date.now()) return { models: hit.models, cached: true }

  const models = await listAiModels(config)

  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value
    if (oldest) cache.delete(oldest)
  }
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, models })

  return { models, cached: false }
}

export function clearModelCache(): void {
  cache.clear()
}
