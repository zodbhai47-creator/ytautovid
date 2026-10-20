import { sources } from '@/components/settings/catalog'

export function SourcesPanel() {
  return (
    <div className="mt-5 animate-fade-in space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {sources.map(([name, license]) => (
          <div key={name} className="rounded-xl border border-line/70 bg-panel/60 p-3.5">
            <p className="text-xs font-bold text-content">{name}</p>
            <p className="mt-1 text-[10px] text-content-faint">{license}</p>
            <p className="mt-2 inline-flex items-center gap-1 rounded-full border border-success/25 bg-success/[0.07] px-1.5 py-0.5 text-[9px] font-semibold text-success">
              <span aria-hidden className="h-1 w-1 rounded-full bg-success" />
              Allowed
            </p>
          </div>
        ))}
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
