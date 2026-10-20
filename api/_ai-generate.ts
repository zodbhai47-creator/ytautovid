import { asArray, asRecord, endpoint, requestJson, UpstreamError } from './_http'
import type { InlineImage } from './_images'
import type { ProviderConfig } from './_keys'

export interface GenerateInput {
  system: string
  prompt: string
  images: InlineImage[]
  json: boolean
  maxTokens: number
  temperature: number
}

export interface GenerateOutcome {
  text: string
  model: string
  usage?: { input?: number; output?: number }
}

const TIMEOUT_MS = 90_000

function requireKey(config: ProviderConfig): string {
  if (!config.key) {
    throw new UpstreamError(
      `No API key for ${config.definition.label}. Paste one in Settings or set ${config.definition.keyEnv}.`,
    )
  }
  return config.key
}

export function defaultModel(config: ProviderConfig): string {
  switch (config.definition.id) {
    case 'anthropic':
      return process.env.ANTHROPIC_MODEL?.trim() || 'claude-sonnet-4-6'
    case 'openai':
      return process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini'
    case 'gemini':
      return process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash'
    default:
      return ''
  }
}

function textFromParts(value: unknown, key: 'text'): string {
  return asArray(value)
    .map((part) => {
      const record = asRecord(part)
      const text = record?.[key]
      return typeof text === 'string' ? text : ''
    })
    .join('\n')
    .trim()
}

async function generateAnthropic(
  config: ProviderConfig,
  model: string,
  input: GenerateInput,
): Promise<GenerateOutcome> {
  const key = requireKey(config)
  const content: Record<string, unknown>[] = [{ type: 'text', text: input.prompt }]
  for (const image of input.images) {
    content.push({
      type: 'image',
      source: { type: 'base64', media_type: image.mediaType, data: image.data },
    })
  }

  const { data } = await requestJson(
    endpoint(config.baseUrl, '/v1/messages'),
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        authorization: `Bearer ${key}`,
        'anthropic-version': '2023-06-01',
        accept: 'application/json',
      },
      body: JSON.stringify({
        model,
        max_tokens: input.maxTokens,
        temperature: input.temperature,
        system: input.system,
        messages: [{ role: 'user', content }],
      }),
    },
    { timeoutMs: TIMEOUT_MS, secrets: [key] },
  )

  const text = textFromParts(asRecord(data)?.content, 'text')
  if (!text) throw new UpstreamError('Anthropic returned an empty response.')
  const usage = asRecord(asRecord(data)?.usage)
  return {
    text,
    model,
    usage: {
      input: typeof usage?.input_tokens === 'number' ? usage.input_tokens : undefined,
      output: typeof usage?.output_tokens === 'number' ? usage.output_tokens : undefined,
    },
  }
}

function openAiContent(input: GenerateInput): unknown {
  if (input.images.length === 0) return input.prompt
  return [
    { type: 'text', text: input.prompt },
    ...input.images.map((image) => ({
      type: 'image_url',
      image_url: { url: `data:${image.mediaType};base64,${image.data}` },
    })),
  ]
}

async function generateOpenAi(
  config: ProviderConfig,
  model: string,
  input: GenerateInput,
): Promise<GenerateOutcome> {
  const key = requireKey(config)
  const { data } = await requestJson(
    endpoint(config.baseUrl, '/chat/completions'),
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${key}`,
        accept: 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: input.temperature,
        max_tokens: input.maxTokens,
        messages: [
          { role: 'system', content: input.system },
          { role: 'user', content: openAiContent(input) },
        ],
      }),
    },
    { timeoutMs: TIMEOUT_MS, secrets: [key] },
  )

  const choice = asRecord(asArray(asRecord(data)?.choices)[0])
  const message = asRecord(choice?.message)
  const content = message?.content
  const text =
    typeof content === 'string'
      ? content.trim()
      : asArray(content)
          .map((part) => {
            const value = asRecord(part)?.text
            return typeof value === 'string' ? value : ''
          })
          .join('\n')
          .trim()

  if (!text) throw new UpstreamError('OpenAI-compatible provider returned an empty response.')
  const usage = asRecord(asRecord(data)?.usage)
  return {
    text,
    model,
    usage: {
      input: typeof usage?.prompt_tokens === 'number' ? usage.prompt_tokens : undefined,
      output: typeof usage?.completion_tokens === 'number' ? usage.completion_tokens : undefined,
    },
  }
}

async function generateGemini(
  config: ProviderConfig,
  model: string,
  input: GenerateInput,
): Promise<GenerateOutcome> {
  const key = requireKey(config)
  const parts: Record<string, unknown>[] = [{ text: input.prompt }]
  for (const image of input.images) {
    parts.push({ inlineData: { mimeType: image.mediaType, data: image.data } })
  }

  const { data } = await requestJson(
    endpoint(config.baseUrl, `/v1beta/models/${encodeURIComponent(model)}:generateContent`),
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': key,
        accept: 'application/json',
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: input.system }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: input.temperature,
          maxOutputTokens: input.maxTokens,
        },
      }),
    },
    { timeoutMs: TIMEOUT_MS, secrets: [key] },
  )

  const candidate = asRecord(asArray(asRecord(data)?.candidates)[0])
  const content = asRecord(candidate?.content)
  const text = textFromParts(content?.parts, 'text')
  if (!text) {
    const blocked = asRecord(candidate?.promptFeedback)?.blockReason
    throw new UpstreamError(
      typeof blocked === 'string'
        ? `Gemini blocked the request (${blocked}).`
        : 'Gemini returned an empty response.',
    )
  }
  const usage = asRecord(asRecord(data)?.usageMetadata)
  return {
    text,
    model,
    usage: {
      input: typeof usage?.promptTokenCount === 'number' ? usage.promptTokenCount : undefined,
      output: typeof usage?.candidatesTokenCount === 'number' ? usage.candidatesTokenCount : undefined,
    },
  }
}

export async function generateText(
  config: ProviderConfig,
  model: string,
  input: GenerateInput,
): Promise<GenerateOutcome> {
  switch (config.definition.id) {
    case 'anthropic':
      return generateAnthropic(config, model, input)
    case 'openai':
      return generateOpenAi(config, model, input)
    case 'gemini':
      return generateGemini(config, model, input)
    default:
      throw new UpstreamError(`${config.definition.label} is not an AI provider.`)
  }
}
