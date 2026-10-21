import type { VercelRequest } from '@vercel/node'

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

export interface ProviderDefinition {
  id: ProviderId
  label: string
  kind: ProviderKind
  keyEnv: string
  baseEnv: string
  defaultBase: string
  requiresKey: boolean
  /** AI providers accept a free-text model id through this env name. */
  modelEnv?: string
  defaultModel?: string
}

/**
 * Every provider is replaceable: point the base URL at any compatible endpoint
 * (proxy, gateway, self-hosted server) without touching code. `x-ae-keys`
 * overrides win over the environment so a single deployment can be re-pointed
 * from Settings.
 */
export const PROVIDERS: readonly ProviderDefinition[] = [
  {
    id: 'anthropic',
    label: 'Anthropic',
    kind: 'ai',
    keyEnv: 'ANTHROPIC_API_KEY',
    baseEnv: 'ANTHROPIC_BASE_URL',
    defaultBase: 'https://api.anthropic.com',
    requiresKey: true,
    modelEnv: 'ANTHROPIC_MODEL',
    defaultModel: 'claude-sonnet-4-6',
  },
  {
    id: 'openai',
    label: 'OpenAI-compatible',
    kind: 'ai',
    keyEnv: 'OPENAI_API_KEY',
    baseEnv: 'OPENAI_BASE_URL',
    defaultBase: 'https://api.openai.com/v1',
    requiresKey: true,
    modelEnv: 'OPENAI_MODEL',
    defaultModel: 'gpt-4o-mini',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    kind: 'ai',
    keyEnv: 'GEMINI_API_KEY',
    baseEnv: 'GEMINI_BASE_URL',
    defaultBase: 'https://generativelanguage.googleapis.com',
    requiresKey: true,
    modelEnv: 'GEMINI_MODEL',
    defaultModel: 'gemini-2.5-flash',
  },
  {
    id: 'deepgram',
    label: 'Deepgram',
    kind: 'speech',
    keyEnv: 'DEEPGRAM_API_KEY',
    baseEnv: 'DEEPGRAM_BASE_URL',
    defaultBase: 'https://api.deepgram.com',
    requiresKey: true,
  },
  {
    id: 'pexels',
    label: 'Pexels',
    kind: 'media',
    keyEnv: 'PEXELS_API_KEY',
    baseEnv: 'PEXELS_BASE_URL',
    defaultBase: 'https://api.pexels.com',
    requiresKey: true,
  },
  {
    id: 'pixabay',
    label: 'Pixabay',
    kind: 'media',
    keyEnv: 'PIXABAY_API_KEY',
    baseEnv: 'PIXABAY_BASE_URL',
    defaultBase: 'https://pixabay.com/api',
    requiresKey: true,
  },
  {
    id: 'flickr',
    label: 'Flickr Commons',
    kind: 'media',
    keyEnv: 'FLICKR_API_KEY',
    baseEnv: 'FLICKR_BASE_URL',
    defaultBase: 'https://api.flickr.com/services/rest',
    requiresKey: false,
  },
  {
    id: 'nasa',
    label: 'NASA',
    kind: 'media',
    keyEnv: 'NASA_API_KEY',
    baseEnv: 'NASA_BASE_URL',
    defaultBase: 'https://images-api.nasa.gov',
    requiresKey: false,
  },
]

export const PROVIDER_MAP: Record<ProviderId, ProviderDefinition> = Object.fromEntries(
  PROVIDERS.map((provider) => [provider.id, provider]),
) as Record<ProviderId, ProviderDefinition>

export const PROVIDER_IDS = PROVIDERS.map((provider) => provider.id)

export const OVERRIDE_HEADER = 'x-ae-keys'
const MAX_OVERRIDE_BYTES = 8192
const MAX_VALUE_LENGTH = 2048

const ALLOWED_OVERRIDES = new Set(
  PROVIDERS.flatMap((provider) =>
    provider.modelEnv ? [provider.keyEnv, provider.baseEnv, provider.modelEnv] : [provider.keyEnv, provider.baseEnv],
  ),
)

export type KeySource = 'override' | 'env' | 'none'
export type BaseSource = 'override' | 'env' | 'default'
export type ModelSource = 'override' | 'env' | 'default' | 'none'

export interface ProviderConfig {
  definition: ProviderDefinition
  key: string | null
  keySource: KeySource
  baseUrl: string
  baseSource: BaseSource
  /** Effective model id (override, env, then the code default). */
  model: string | null
  modelSource: ModelSource
  /** Non-null when the configured base URL is unusable. */
  configError: string | null
}

export interface OverrideResult {
  values: Record<string, string>
  error?: string
}

export function isProviderId(value: unknown): value is ProviderId {
  return typeof value === 'string' && value in PROVIDER_MAP
}

function headerValue(req: VercelRequest, name: string): string | null {
  const raw = req.headers[name]
  if (Array.isArray(raw)) return raw.join('')
  return typeof raw === 'string' ? raw : null
}

/**
 * Parses `x-ae-keys`. Only registered env names are accepted; anything else is
 * dropped so the header can never steer unrelated server configuration.
 */
export function readOverrides(req: VercelRequest): OverrideResult {
  const raw = headerValue(req, OVERRIDE_HEADER)
  if (!raw) return { values: {} }
  if (raw.length > MAX_OVERRIDE_BYTES) {
    return { values: {}, error: 'Key override header is too large.' }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { values: {}, error: 'Key override header is not valid JSON.' }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { values: {}, error: 'Key override header must be a JSON object.' }
  }

  const values: Record<string, string> = {}
  for (const [name, value] of Object.entries(parsed)) {
    if (!ALLOWED_OVERRIDES.has(name)) continue
    if (typeof value !== 'string') continue
    const trimmed = value.trim()
    if (!trimmed || trimmed.length > MAX_VALUE_LENGTH) continue
    values[name] = trimmed
  }

  return { values }
}

interface BaseCheck {
  url?: string
  error?: string
}

function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (
    host === 'localhost' ||
    host === 'localhost.localdomain' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true
  }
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

export function checkBaseUrl(value: string): BaseCheck {
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    return { error: 'Base URL is not a valid URL.' }
  }

  if (parsed.username || parsed.password) {
    return { error: 'Base URL must not contain credentials.' }
  }
  if (parsed.search || parsed.hash) {
    return { error: 'Base URL must not contain a query string or fragment.' }
  }

  const allowHttp = process.env.AE_ALLOW_HTTP_BASE_URLS === '1'
  if (parsed.protocol !== 'https:' && !(allowHttp && parsed.protocol === 'http:')) {
    return {
      error: allowHttp
        ? 'Base URL must use https (or http when AE_ALLOW_HTTP_BASE_URLS=1).'
        : 'Base URL must use https.',
    }
  }
  if (isPrivateHost(parsed.hostname)) {
    return { error: 'Base URL must be a public hostname, not localhost or a private network address.' }
  }

  return { url: parsed.toString().replace(/\/+$/, '') }
}

export function resolveProvider(id: ProviderId, overrides: Record<string, string>): ProviderConfig {
  const definition = PROVIDER_MAP[id]

  const overrideKey = overrides[definition.keyEnv]?.trim() ?? ''
  const envKey = process.env[definition.keyEnv]?.trim() ?? ''
  const key = overrideKey || envKey || null
  const keySource: KeySource = overrideKey ? 'override' : envKey ? 'env' : 'none'

  const overrideBase = overrides[definition.baseEnv]?.trim() ?? ''
  const envBase = process.env[definition.baseEnv]?.trim() ?? ''
  const baseSource: BaseSource = overrideBase ? 'override' : envBase ? 'env' : 'default'
  const rawBase = overrideBase || envBase || definition.defaultBase

  const checked = checkBaseUrl(rawBase)

  const overrideModel = definition.modelEnv ? overrides[definition.modelEnv]?.trim() ?? '' : ''
  const envModel = definition.modelEnv ? process.env[definition.modelEnv]?.trim() ?? '' : ''
  const model = overrideModel || envModel || definition.defaultModel || null
  const modelSource: ModelSource = overrideModel
    ? 'override'
    : envModel
      ? 'env'
      : definition.defaultModel
        ? 'default'
        : 'none'

  return {
    definition,
    key,
    keySource,
    baseUrl: checked.url ?? definition.defaultBase,
    baseSource,
    model,
    modelSource,
    configError: checked.error ?? null,
  }
}

/** Safe shape for the browser — never includes the key itself. */
export function describeProvider(config: ProviderConfig) {
  const { definition } = config
  return {
    id: definition.id,
    label: definition.label,
    kind: definition.kind,
    keyEnv: definition.keyEnv,
    baseEnv: definition.baseEnv,
    modelEnv: definition.modelEnv,
    model: config.model,
    modelSource: config.modelSource,
    defaultBase: definition.defaultBase,
    baseUrl: config.baseUrl,
    baseSource: config.baseSource,
    keySource: config.keySource,
    requiresKey: definition.requiresKey,
    configured: config.configError === null && (config.key !== null || !definition.requiresKey),
    configError: config.configError ?? undefined,
  }
}
