import { Info } from 'lucide-react'
import { ProviderCard } from '@/components/settings/ProviderCard'
import { providers } from '@/components/settings/catalog'

export interface ProvidersPanelProps {
  onTest: () => void
}

export function ProvidersPanel({ onTest }: ProvidersPanelProps) {
  return (
    <div className="mt-5 animate-fade-in">
      <div className="mb-4 flex items-start gap-3 rounded-xl border border-accent/25 bg-accent/[0.06] px-4 py-3.5">
        <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-accent-soft" />
        <div>
          <p className="text-xs font-bold text-white">Connection testing unlocks in Phase 2</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-content-muted">
            These cards will run a real, cheapest-possible request and report latency. Wrong keys will
            explain exactly why they failed.
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {providers.map((provider) => (
          <ProviderCard key={provider.name} {...provider} onTest={onTest} />
        ))}
      </div>
    </div>
  )
}
