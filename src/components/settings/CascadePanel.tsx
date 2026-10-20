import { GripVertical, Sparkles } from 'lucide-react'
import { Select, Toggle } from '@/components/ui'
import { cascade } from '@/components/settings/catalog'

export function CascadePanel() {
  return (
    <div className="mt-5 animate-fade-in space-y-4">
      <div className="rounded-xl border border-line/80 bg-panel">
        <div className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-white">Fallback order</h2>
            <p className="mt-0.5 text-xs text-content-muted">
              Tried top to bottom. Auth failures skip a provider; timeouts retry once.
            </p>
          </div>
          <span className="rounded-full border border-line bg-void/50 px-2 py-1 font-mono text-[10px] text-content-faint">
            6 entries
          </span>
        </div>

        <ol className="divide-y divide-line/60">
          {cascade.map((entry, index) => (
            <li key={`${entry.provider}-${entry.model}`} className="flex items-center gap-3 px-4 py-3">
              <GripVertical aria-hidden className="h-4 w-4 shrink-0 text-content-faint/50" />
              <span className="w-4 shrink-0 font-mono text-[10px] text-content-faint">{index + 1}</span>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-panel-alt text-[10px] font-extrabold text-content-muted">
                {entry.provider.slice(0, 1)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-content">{entry.model}</p>
                <p className="text-[10px] text-content-faint">
                  {entry.provider} · {entry.role}
                </p>
              </div>
              <span className="hidden rounded border border-line/70 bg-void/40 px-1.5 py-0.5 font-mono text-[9px] text-content-faint sm:inline">
                enabled
              </span>
              <Toggle checked disabled hideLabel label={`Enable ${entry.model}`} onChange={() => undefined} />
            </li>
          ))}
        </ol>
      </div>

      <div className="rounded-xl border border-line/80 bg-panel p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-panel-alt text-accent-soft">
              <Sparkles aria-hidden className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-white">Vision model</h2>
              <p className="mt-0.5 max-w-md text-xs leading-relaxed text-content-muted">
                Checks candidate footage against the spoken sentence during verification.
              </p>
            </div>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Select
            label="Provider"
            defaultValue="gemini"
            disabled
            options={[
              { value: 'gemini', label: 'Google Gemini' },
              { value: 'anthropic', label: 'Anthropic' },
            ]}
          />
          <Select
            label="Model"
            defaultValue="flash"
            disabled
            options={[{ value: 'flash', label: 'Gemini Flash (cheapest)' }]}
          />
        </div>
      </div>
    </div>
  )
}
