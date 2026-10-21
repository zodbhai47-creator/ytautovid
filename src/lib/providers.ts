import { api, ApiError } from './api'

export type ProviderId =
  | 'anthropic'
  | 'openai'
  | 'gemini'
  | 'deepgram'
  | 'pexels'
  | 'pixabay'
  | 'flickr'
  | 'nasa'

export type ProviderKind = 'ai' | 'speech' | 'media'

export interface ProviderStatus {
  id: ProviderId
  label: string
  kind: ProviderKind
  keyEnv: string
  baseEnv: string
  modelEnv?: string
  model?: string | null
  modelSource?: 'override' | 'env' | 'default' | 'none'
  defaultBase: string
  baseUrl: string
  baseSource: 'override' | 'env' | 'default'
  keySource: 'override' | 'env' | 'none'
  requiresKey: boolean
  configured: boolean
  configError?: string
}

export interface ProviderSnapshot {
  providers: ProviderStatus[]
  allowHttpBaseUrls: boolean
  checkedAt: number
}

export interface ModelInfo {
  id: string
  label: string
  hint?: string
}

export interface TestResult {
  ok: boolean
  provider: string
  latencyMs?: number
  detail?: string
  error?: string
  status?: number
  keySource?: string
  baseSource?: string
  testedAt?: number
}

export interface ModelResult {
  ok: boolean
  provider: string
  models: ModelInfo[]
  supported?: boolean
  cached?: boolean
  error?: string
  detail?: string
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message
  return fallback
}

export function fetchProviderSnapshot(): Promise<ProviderSnapshot> {
  return api<ProviderSnapshot>('/api/providers')
}

export async function testProvider(id: ProviderId): Promise<TestResult> {
  try {
    return await api<TestResult>('/api/test', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  } catch (error) {
    return {
      ok: false,
      provider: id,
      error: errorMessage(error, 'Could not reach the provider test endpoint.'),
    }
  }
}

export async function fetchModels(id: ProviderId): Promise<ModelResult> {
  try {
    return await api<ModelResult>('/api/models', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  } catch (error) {
    return {
      ok: false,
      provider: id,
      models: [],
      error: errorMessage(error, 'Could not reach the model listing endpoint.'),
    }
  }
}
