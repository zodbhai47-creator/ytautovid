import { asArray, asRecord, endpoint, requestJson, UpstreamError } from './_http.js'
import type { ProviderConfig } from './_keys.js'

export interface ModelInfo {
  id: string
  label: string
  hint?: string
}

export interface TestOutcome {
  detail: string
  latencyMs: number
}

function requireKey(config: ProviderConfig): string {
  if (!config.key) {
    throw new UpstreamError(
      `No API key for ${config.definition.label}. Paste one in Settings or set ${config.definition.keyEnv}.`,
    )
  }
  return config.key
}

function anthropicHeaders(key: string): Record<string, string> {
  return {
    // Dual auth so hosted Anthropic and compatible proxies both accept the request.
    'x-api-key': key,
    authorization: `Bearer ${key}`,
    'anthropic-version': '2023-06-01',
    accept: 'application/json',
  }
}

function modelLabel(value: unknown, id: string): string {
  const record = asRecord(value)
  const display = record?.display_name ?? record?.displayName
  return typeof display === 'string' && display.trim() ? display : id
}

function geminiId(name: string): string {
  return name.startsWith('models/') ? name.slice('models/'.length) : name
}

async function testAnthropic(config: ProviderConfig): Promise<TestOutcome> {
  const key = requireKey(config)
  const { data, ms } = await requestJson(
    endpoint(config.baseUrl, '/v1/models?limit=3'),
    { headers: anthropicHeaders(key) },
    { secrets: [key] },
  )
  const first = asRecord(asArray(asRecord(data)?.data)[0])
  const model = typeof first?.id === 'string' ? first.id : null
  return {
    detail: model ? `Key accepted — ${model} available` : 'Key accepted — models endpoint reachable',
    latencyMs: ms,
  }
}

async function testOpenAi(config: ProviderConfig): Promise<TestOutcome> {
  const key = requireKey(config)
  const { data, ms } = await requestJson(
    endpoint(config.baseUrl, '/models'),
    { headers: { authorization: `Bearer ${key}`, accept: 'application/json' } },
    { secrets: [key] },
  )
  const first = asRecord(asArray(asRecord(data)?.data)[0])
  const model = typeof first?.id === 'string' ? first.id : null
  return {
    detail: model ? `Key accepted — ${model} available` : 'Key accepted — models endpoint reachable',
    latencyMs: ms,
  }
}

async function testGemini(config: ProviderConfig): Promise<TestOutcome> {
  const key = requireKey(config)
  const { data, ms } = await requestJson(
    endpoint(config.baseUrl, '/v1beta/models?pageSize=1'),
    { headers: { 'x-goog-api-key': key, accept: 'application/json' } },
    { secrets: [key] },
  )
  const first = asRecord(asArray(asRecord(data)?.models)[0])
  const model = typeof first?.name === 'string' ? geminiId(first.name) : null
  return {
    detail: model ? `Key accepted — ${model} available` : 'Key accepted — models endpoint reachable',
    latencyMs: ms,
  }
}

export async function testAiProvider(config: ProviderConfig): Promise<TestOutcome> {
  switch (config.definition.id) {
    case 'anthropic':
      return testAnthropic(config)
    case 'openai':
      return testOpenAi(config)
    case 'gemini':
      return testGemini(config)
    default:
      throw new UpstreamError(`${config.definition.label} is not an AI provider.`)
  }
}

async function listAnthropic(config: ProviderConfig): Promise<ModelInfo[]> {
  const key = requireKey(config)
  const { data } = await requestJson(
    endpoint(config.baseUrl, '/v1/models?limit=100'),
    { headers: anthropicHeaders(key) },
    { secrets: [key] },
  )
  return asArray(asRecord(data)?.data).flatMap((entry) => {
    const id = asRecord(entry)?.id
    if (typeof id !== 'string') return []
    return [{ id, label: modelLabel(entry, id) }]
  })
}

async function listOpenAi(config: ProviderConfig): Promise<ModelInfo[]> {
  const key = requireKey(config)
  const { data } = await requestJson(
    endpoint(config.baseUrl, '/models'),
    { headers: { authorization: `Bearer ${key}`, accept: 'application/json' } },
    { secrets: [key] },
  )
  return asArray(asRecord(data)?.data).flatMap((entry) => {
    const id = asRecord(entry)?.id
    if (typeof id !== 'string') return []
    return [{ id, label: modelLabel(entry, id) }]
  })
}

async function listGemini(config: ProviderConfig): Promise<ModelInfo[]> {
  const key = requireKey(config)
  const { data } = await requestJson(
    endpoint(config.baseUrl, '/v1beta/models?pageSize=100'),
    { headers: { 'x-goog-api-key': key, accept: 'application/json' } },
    { secrets: [key] },
  )
  return asArray(asRecord(data)?.models).flatMap((entry) => {
    const record = asRecord(entry)
    const name = record?.name
    if (!record || typeof name !== 'string') return []
    const methods = asArray(record.supportedGenerationMethods)
    if (methods.length > 0 && !methods.includes('generateContent')) return []
    const id = geminiId(name)
    return [{ id, label: modelLabel(entry, id), hint: 'generateContent' }]
  })
}

export async function listAiModels(config: ProviderConfig): Promise<ModelInfo[]> {
  switch (config.definition.id) {
    case 'anthropic':
      return listAnthropic(config)
    case 'openai':
      return listOpenAi(config)
    case 'gemini':
      return listGemini(config)
    default:
      return []
  }
}
