import { useState } from 'react'
import { Loader2, Sparkles } from 'lucide-react'
import { Button, Input } from '@/components/ui'
import type { ProviderMeta } from '@/components/settings/catalog'
import { fetchModels, type ModelInfo } from '@/lib/providers'
import { cn } from '@/lib/utils'

export interface ModelFieldProps {
  provider: ProviderMeta
  value: string
  saved: string
  effective?: string | null
  hasKey: boolean
  apiUnavailable: boolean
  onChange: (value: string) => void
}

/**
 * Free-text model id with optional discovery. There is deliberately no
 * validation or dropdown: a gateway can expose any id, so exactly what the
 * user types is what the API receives.
 */
export function ModelField({
  provider,
  value,
  saved,
  effective,
  hasKey,
  apiUnavailable,
  onChange,
}: ModelFieldProps) {
  const [models, setModels] = useState<ModelInfo[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)

  const listModels = async () => {
    setLoading(true)
    setError(null)
    const result = await fetchModels(provider.id)
    setLoading(false)
    setLoaded(true)
    if (!result.ok) {
      setModels([])
      setError(result.error ?? 'The provider did not return a model list.')
      return
    }
    setModels(result.models)
    if (result.models.length === 0) setError('No models were returned. You can still type any id.')
  }

  const hint = saved
    ? `Saved in this browser as ${provider.modelEnv}. Takes priority over the cascade entries for ${provider.name}.`
    : effective
      ? `Server/default model: ${effective}. Leave blank to keep using it.`
      : 'Type any model id. It is sent exactly as entered.'

  return (
    <div className="mt-3 rounded-lg border border-line/60 bg-void/25 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="field-label mb-0">Model ID</p>
          <p className="mt-1 text-[10px] leading-relaxed text-content-faint">
            Free text, no validation. Custom gateway ids are fine.
          </p>
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => void listModels()}
          isLoading={loading}
          disabled={!hasKey || apiUnavailable}
          title={
            apiUnavailable
              ? 'The provider API is unavailable'
              : hasKey
                ? 'Ask this provider for its model list'
                : 'Add a key first'
          }
        >
          {!loading ? <Sparkles aria-hidden className="h-3.5 w-3.5" /> : null}
          List models
        </Button>
      </div>

      <Input
        aria-label={`${provider.name} model ID`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={provider.modelPlaceholder ?? 'Model id'}
        hint={hint}
        autoComplete="off"
        spellCheck={false}
        containerClassName="mt-2"
        className="font-mono text-xs"
      />

      {loaded ? (
        <div className="mt-2">
          {error ? (
            <p className="text-[10px] leading-relaxed text-content-faint">{error}</p>
          ) : (
            <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto">
              {models.map((model) => (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => onChange(model.id)}
                  title={model.label}
                  className={cn(
                    'max-w-full truncate rounded border px-1.5 py-0.5 font-mono text-[10px] transition',
                    value === model.id
                      ? 'border-accent/50 bg-accent/10 text-accent-soft'
                      : 'border-line bg-panel/70 text-content-muted hover:border-line-bright hover:text-white',
                  )}
                >
                  {model.id}
                </button>
              ))}
            </div>
          )}
          {loading ? null : (
            <p className="mt-1.5 text-[9px] text-content-faint">
              {models.length > 0 ? 'Click a suggestion or keep your own id.' : 'Discovery is optional.'}
            </p>
          )}
        </div>
      ) : loading ? (
        <p className="mt-2 flex items-center gap-1.5 text-[10px] text-content-faint">
          <Loader2 aria-hidden className="h-3 w-3 animate-spin" />
          Asking {provider.name} for models…
        </p>
      ) : null}
    </div>
  )
}
