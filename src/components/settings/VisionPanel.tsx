import { Sparkles } from 'lucide-react'
import { Input, Select } from '@/components/ui'
import { AI_PROVIDER_IDS, providerMeta, type VisionChoice } from '@/components/settings/catalog'
import type { ModelInfo, ProviderId } from '@/lib/providers'

export interface VisionPanelProps {
  value: VisionChoice
  models: Partial<Record<ProviderId, ModelInfo[]>>
  onChange: (next: VisionChoice) => void
}

export function VisionPanel({ value, models, onChange }: VisionPanelProps) {
  return (
    <div className="rounded-xl border border-line/80 bg-panel p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-panel-alt text-accent-soft">
          <Sparkles aria-hidden className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-sm font-bold text-white">Vision model</h2>
          <p className="mt-0.5 max-w-md text-xs leading-relaxed text-content-muted">
            Checks candidate footage against the spoken sentence during verification.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Select
          label="Provider"
          value={value.providerId}
          onChange={(event) => onChange({ providerId: event.target.value as ProviderId, model: '' })}
          options={AI_PROVIDER_IDS.map((id) => ({ value: id, label: providerMeta(id).name }))}
        />
        <Input
          label="Model"
          value={value.model}
          onChange={(event) => onChange({ ...value, model: event.target.value })}
          placeholder="gemini-2.5-flash"
          list="vision-models"
          spellCheck={false}
          className="font-mono text-xs"
        />
        <datalist id="vision-models">
          {(models[value.providerId] ?? []).map((model) => (
            <option key={model.id} value={model.id}>
              {model.label}
            </option>
          ))}
        </datalist>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-content-faint">
        Cheapest capable model wins. Vision calls are only made when a spoken sentence needs a
        visual check.
      </p>
    </div>
  )
}
