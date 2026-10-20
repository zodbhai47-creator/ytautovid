export interface ProviderSpec {
  name: string
  role: string
  mark: string
  tone: string
  envName: string
  baseUrl?: string
  keyPlaceholder?: string
}

export const providers: ProviderSpec[] = [
  {
    name: 'Anthropic',
    role: 'Primary director brain',
    mark: 'A',
    tone: 'from-orange-500/30 to-amber-700/20 text-orange-200',
    envName: 'ANTHROPIC_API_KEY',
    baseUrl: 'https://true-sota.com',
  },
  {
    name: 'OpenAI-compatible',
    role: 'Backup brain, any compatible API',
    mark: 'O',
    tone: 'from-emerald-500/30 to-teal-700/20 text-emerald-200',
    envName: 'OPENAI_API_KEY',
    baseUrl: 'https://api.openai.com/v1',
  },
  {
    name: 'Google Gemini',
    role: 'Fallback + vision verification',
    mark: 'G',
    tone: 'from-sky-500/30 to-blue-700/20 text-sky-200',
    envName: 'GEMINI_API_KEY',
  },
  {
    name: 'Deepgram',
    role: 'Transcription · nova-3',
    mark: 'D',
    tone: 'from-violet-500/30 to-indigo-700/20 text-violet-200',
    envName: 'DEEPGRAM_API_KEY',
    keyPlaceholder: 'Server key (needs Member scope)',
  },
  {
    name: 'Pexels',
    role: 'Stock video and photography',
    mark: 'P',
    tone: 'from-teal-500/30 to-cyan-700/20 text-teal-200',
    envName: 'PEXELS_API_KEY',
  },
  {
    name: 'Pixabay',
    role: 'Stock video and photography',
    mark: 'P',
    tone: 'from-lime-500/30 to-green-700/20 text-lime-200',
    envName: 'PIXABAY_API_KEY',
  },
  {
    name: 'Flickr Commons',
    role: 'Historical photography',
    mark: 'F',
    tone: 'from-rose-500/30 to-pink-700/20 text-rose-200',
    envName: 'FLICKR_API_KEY',
    keyPlaceholder: 'Optional — Commons works better with it',
  },
]

export interface CascadeEntry {
  provider: string
  model: string
  role: string
}

export const cascade: CascadeEntry[] = [
  { provider: 'Anthropic', model: 'claude-opus-4-6', role: 'Primary' },
  { provider: 'Anthropic', model: 'claude-sonnet-4-6', role: 'Balanced' },
  { provider: 'Anthropic', model: 'claude-haiku-4-5', role: 'Speed' },
  { provider: 'Gemini', model: 'best Pro from /models', role: 'Fallback' },
  { provider: 'Gemini', model: 'best Flash from /models', role: 'Fallback' },
  { provider: 'OpenAI', model: 'configured model', role: 'Last resort' },
]

export const sources: ReadonlyArray<readonly [string, string]> = [
  ['Pexels', 'Pexels License'],
  ['Pixabay', 'Pixabay License'],
  ['Wikimedia', 'PD · CC0 · CC BY'],
  ['NASA', 'Public domain'],
  ['Internet Archive', 'PD · Prelinger'],
  ['Library of Congress', 'No known restrictions'],
  ['Openverse', 'CC0 · PDM · CC BY'],
  ['Flickr Commons', 'No known copyright'],
]
