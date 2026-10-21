import { KeyRound, ShieldCheck } from 'lucide-react'
import { sources } from '@/components/settings/catalog'
import type { ProviderId, ProviderStatus } from '@/lib/providers'

export interface SourcesPanelProps {
  byId: Partial<Record<ProviderId, ProviderStatus>>
}

const keyPill =
  'inline-flex items-center gap-1 rounded-full border border-warning/30 bg-warning/10 px-1.5 py-0.5 text-[9px] font-semibold text-warning'
const readyPill =
  'inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/10 px-1.5 py-0.5 text-[9px] font-semibold text-accent-soft'
const keylessPill =
  'inline-flex items-center gap-1 rounded-full border border-success/25 bg-success/[0.07] px-1.5 py-0.5 text-[9px] font-semibold text-success'
const optionalPill =
  'inline-flex items-center gap-1 rounded-full border border-line bg-void/50 px-1.5 py-0.5 text-[9px] font-semibold text-content-muted'

export function SourcesPanel({ byId }: SourcesPanelProps) {
  return (
    <div className="mt-5 animate-fade-in space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {sources.map((source) => {
          const status = source.providerId ? byId[source.providerId] : undefined
          const ready = Boolean(status?.configured)

          return (
            <div key={source.name} className="rounded-xl border border-line/70 bg-panel/60 p-3.5">
              <p className="text-xs font-bold text-content">{source.name}</p>
              <p className="mt-1 text-[10px] text-content-faint">{source.license}</p>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <p className="inline-flex items-center gap-1 rounded-full border border-success/25 bg-success/[0.07] px-1.5 py-0.5 text-[9px] font-semibold text-success">
                  <span aria-hidden className="h-1 w-1 rounded-full bg-success" />
                  Allowed
                </p>

                {source.access === 'keyless' ? (
                  <p className={keylessPill}>
                    <ShieldCheck aria-hidden className="h-2.5 w-2.5" />
                    Keyless · Auto-active
                  </p>
                ) : source.access === 'optional' ? (
                  <p className={optionalPill}>
                    <KeyRound aria-hidden className="h-2.5 w-2.5" />
                    Optional
                  </p>
                ) : (
                  <p className={ready ? readyPill : keyPill}>
                    <KeyRound aria-hidden className="h-2.5 w-2.5" />
                    {ready ? 'Key ready' : 'Needs key'}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="rounded-xl border border-line/70 bg-panel/40 p-4">
        <p className="text-xs font-bold text-white">How source access works</p>
        <p className="mt-1 text-[11px] leading-relaxed text-content-muted">
          Pexels and Pixabay need a key. NASA and Flickr accept optional keys. Wikimedia Commons,
          Internet Archive, Library of Congress and Openverse are keyless and active automatically —
          there is no key field for them. Pixabay media streams directly from its CDN as soon as a
          key is saved; there is no proxy redirect.
        </p>
      </div>

      <div className="rounded-xl border border-line/70 bg-panel/40 p-4">
        <p className="text-xs font-bold text-white">Licence policy</p>
        <p className="mt-1 text-[11px] leading-relaxed text-content-muted">
          Only public domain, CC0, Pexels, Pixabay and CC BY assets are accepted. Non-commercial,
          no-derivatives, share-alike and unknown licences are dropped at the source adapter.
          Attribution is written to a credits file for every export.
        </p>
      </div>
    </div>
  )
}
