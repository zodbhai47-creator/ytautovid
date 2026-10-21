import type { ProviderId } from '@/lib/providers'
import { FALLBACK_CASCADE, FALLBACK_VISION } from '@/lib/cascade'

export interface ProviderMeta {
  id: ProviderId
  name: string
  role: string
  mark: string
  tone: string
  keyEnv: string
  baseEnv: string
  modelEnv?: string
  modelPlaceholder?: string
  defaultModel?: string
  defaultBase: string
  docsUrl: string
  docsLabel: string
  keyPlaceholder: string
  note?: string
}

/**
 * UI-side catalog. Provider ids and env names pair with `api/_keys.ts`.
 * Swapping a provider means changing its key env, base URL and docs link here —
 * no adapter logic is tied to a specific vendor beyond its wire format.
 */
export const providers: ProviderMeta[] = [
  {
    id: 'anthropic',
    name: 'Anthropic',
    role: 'Primary director brain',
    mark: 'A',
    tone: 'from-orange-500/30 to-amber-700/20 text-orange-200',
    keyEnv: 'ANTHROPIC_API_KEY',
    baseEnv: 'ANTHROPIC_BASE_URL',
    modelEnv: 'ANTHROPIC_MODEL',
    modelPlaceholder: 'claude-opus-5.5',
    defaultModel: 'claude-sonnet-4-6',
    defaultBase: 'https://api.anthropic.com',
    docsUrl: 'https://docs.anthropic.com/en/api/getting-started',
    docsLabel: 'Anthropic API docs',
    keyPlaceholder: 'Paste an Anthropic key',
    note: 'Any Anthropic-compatible endpoint works — point the base URL at your proxy.',
  },
  {
    id: 'openai',
    name: 'OpenAI-compatible',
    role: 'Backup brain · any compatible API',
    mark: 'O',
    tone: 'from-emerald-500/30 to-teal-700/20 text-emerald-200',
    keyEnv: 'OPENAI_API_KEY',
    baseEnv: 'OPENAI_BASE_URL',
    modelEnv: 'OPENAI_MODEL',
    modelPlaceholder: 'deepseek-v4.1',
    defaultModel: 'gpt-4o-mini',
    defaultBase: 'https://api.openai.com/v1',
    docsUrl: 'https://platform.openai.com/api-keys',
    docsLabel: 'OpenAI API keys',
    keyPlaceholder: 'Paste an OpenAI-compatible key',
    note: 'OpenAI, OpenRouter, Groq, DeepSeek, Ollama gateways — all speak this shape.',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    role: 'Fallback + vision verification',
    mark: 'G',
    tone: 'from-sky-500/30 to-blue-700/20 text-sky-200',
    keyEnv: 'GEMINI_API_KEY',
    baseEnv: 'GEMINI_BASE_URL',
    modelEnv: 'GEMINI_MODEL',
    modelPlaceholder: 'gemini-2.5-pro',
    defaultModel: 'gemini-2.5-flash',
    defaultBase: 'https://generativelanguage.googleapis.com',
    docsUrl: 'https://aistudio.google.com/app/apikey',
    docsLabel: 'Google AI Studio keys',
    keyPlaceholder: 'Paste a Gemini API key',
  },
  {
    id: 'deepgram',
    name: 'Deepgram',
    role: 'Transcription · nova-3',
    mark: 'D',
    tone: 'from-violet-500/30 to-indigo-700/20 text-violet-200',
    keyEnv: 'DEEPGRAM_API_KEY',
    baseEnv: 'DEEPGRAM_BASE_URL',
    defaultBase: 'https://api.deepgram.com',
    docsUrl: 'https://console.deepgram.com/',
    docsLabel: 'Deepgram console',
    keyPlaceholder: 'Server key with Member scope',
    note: 'Scoped keys cannot list projects; use a Member key or expect a 403.',
  },
  {
    id: 'pexels',
    name: 'Pexels',
    role: 'Stock video and photography',
    mark: 'P',
    tone: 'from-teal-500/30 to-cyan-700/20 text-teal-200',
    keyEnv: 'PEXELS_API_KEY',
    baseEnv: 'PEXELS_BASE_URL',
    defaultBase: 'https://api.pexels.com',
    docsUrl: 'https://www.pexels.com/api/',
    docsLabel: 'Pexels API',
    keyPlaceholder: 'Paste a Pexels key',
  },
  {
    id: 'pixabay',
    name: 'Pixabay',
    role: 'Stock video and photography',
    mark: 'P',
    tone: 'from-lime-500/30 to-green-700/20 text-lime-200',
    keyEnv: 'PIXABAY_API_KEY',
    baseEnv: 'PIXABAY_BASE_URL',
    defaultBase: 'https://pixabay.com/api',
    docsUrl: 'https://pixabay.com/api/docs/',
    docsLabel: 'Pixabay API docs',
    keyPlaceholder: 'Paste a Pixabay key',
    note: 'Pixabay media streams directly from cdn.pixabay.com; no proxy redirect is used.',
  },
  {
    id: 'flickr',
    name: 'Flickr Commons',
    role: 'Historical photography',
    mark: 'F',
    tone: 'from-rose-500/30 to-pink-700/20 text-rose-200',
    keyEnv: 'FLICKR_API_KEY',
    baseEnv: 'FLICKR_BASE_URL',
    defaultBase: 'https://api.flickr.com/services/rest',
    docsUrl: 'https://www.flickr.com/services/apps/create/',
    docsLabel: 'Create a Flickr app',
    keyPlaceholder: 'Optional — Commons is better with a key',
  },
  {
    id: 'nasa',
    name: 'NASA',
    role: 'Space and Earth imagery',
    mark: 'N',
    tone: 'from-slate-500/30 to-indigo-700/20 text-indigo-200',
    keyEnv: 'NASA_API_KEY',
    baseEnv: 'NASA_BASE_URL',
    defaultBase: 'https://images-api.nasa.gov',
    docsUrl: 'https://images.nasa.gov/',
    docsLabel: 'NASA Image Library',
    keyPlaceholder: 'Optional - keyless works',
    note: 'The NASA Image and Video Library works without a key; a key is optional.',
  },
]

export function providerMeta(id: ProviderId): ProviderMeta {
  return providers.find((provider) => provider.id === id) ?? providers[0]!
}

export const AI_PROVIDER_IDS: ProviderId[] = ['anthropic', 'openai', 'gemini']

export interface CascadeEntry {
  id: string
  providerId: ProviderId
  model: string
  enabled: boolean
}

export const DEFAULT_CASCADE: CascadeEntry[] = FALLBACK_CASCADE.map((entry, index) => ({
  id: `c${index + 1}`,
  ...entry,
  enabled: true,
}))

export interface VisionChoice {
  providerId: ProviderId
  model: string
}

export const DEFAULT_VISION: VisionChoice = { ...FALLBACK_VISION }

export interface SourceMeta {
  name: string
  license: string
  access: 'key' | 'optional' | 'keyless'
  providerId?: ProviderId
}

export const sources: SourceMeta[] = [
  { name: 'Pexels', license: 'Pexels License', access: 'key', providerId: 'pexels' },
  { name: 'Pixabay', license: 'Pixabay License', access: 'key', providerId: 'pixabay' },
  { name: 'Flickr Commons', license: 'No known copyright', access: 'optional', providerId: 'flickr' },
  { name: 'NASA', license: 'Public domain', access: 'optional', providerId: 'nasa' },
  { name: 'Wikimedia Commons', license: 'PD · CC0 · CC BY', access: 'keyless' },
  { name: 'Internet Archive', license: 'PD · Prelinger', access: 'keyless' },
  { name: 'Library of Congress', license: 'No known restrictions', access: 'keyless' },
  { name: 'Openverse', license: 'CC0 · PDM · CC BY', access: 'keyless' },
]
