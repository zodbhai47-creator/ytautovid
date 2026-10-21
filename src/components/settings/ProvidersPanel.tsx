import { AlertTriangle, Info, ShieldCheck } from 'lucide-react'
import { ProviderCard } from '@/components/settings/ProviderCard'
import { providers } from '@/components/settings/catalog'
import type { ProviderId, ProviderStatus } from '@/lib/providers'

export interface ProvidersPanelProps {
  byId: Partial<Record<ProviderId, ProviderStatus>>
  loading: boolean
  error: string | null
}

export function ProvidersPanel({ byId, loading, error }: ProvidersPanelProps) {
  const ready = providers.filter((provider) => byId[provider.id]?.configured).length
  const unavailable = Boolean(error)

  return (
    <div className="mt-5 animate-fade-in">
      <h2 className="sr-only">AI providers</h2>
      <div className="mb-4 flex items-start gap-3 rounded-xl border border-accent/25 bg-accent/[0.06] px-4 py-3.5">
        <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-accent-soft" />
        <div className="min-w-0">
          <p className="text-xs font-bold text-white">
            {loading ? 'Checking server keys…' : `${ready} of ${providers.length} providers ready`}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-content-muted">
            Server keys stay in the environment. Anything you paste here is stored in this browser
            only and overrides the server value for your requests.
          </p>
        </div>
      </div>

      {unavailable ? (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/[0.06] px-4 py-3.5">
          <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-white">Provider API unavailable</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-content-muted">{error}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-content-faint">
              Keys can still be saved locally; connection tests and model lists need the /api runtime.
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {providers.map((provider) => (
          <ProviderCard
            key={provider.id}
            provider={provider}
            status={byId[provider.id]}
            apiUnavailable={unavailable}
          />
        ))}
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-xl border border-line/70 bg-panel/40 px-4 py-3 text-[11px] leading-relaxed text-content-faint">
        <ShieldCheck aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success/70" />
        Keys are sent only to this site&apos;s own /api routes through the x-ae-keys header, never to a
        third party from the browser. Use the Storage tab to clear them.
      </p>
    </div>
  )
}
