import { Database, HardDrive } from 'lucide-react'
import { Button } from '@/components/ui'

export interface StoragePanelProps {
  onAction: () => void
}

export function StoragePanel({ onAction }: StoragePanelProps) {
  return (
    <div className="mt-5 animate-fade-in grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border border-line/80 bg-panel p-5">
        <div className="flex items-center gap-2">
          <HardDrive aria-hidden className="h-4 w-4 text-accent-soft" />
          <h2 className="text-sm font-bold text-white">Local database</h2>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-content-muted">
          Projects, uploads, downloaded footage and exports are stored in IndexedDB. Nothing is sent to
          a database we control.
        </p>
        <div className="mt-4 flex items-center justify-between rounded-lg border border-line/70 bg-void/40 px-3 py-2.5">
          <span className="text-[11px] text-content-faint">Persistent storage</span>
          <span className="font-mono text-[10px] text-content-faint">asked on first upload</span>
        </div>
        <Button variant="secondary" size="sm" className="mt-4" onClick={onAction} disabled>
          Clear stock cache
        </Button>
      </div>

      <div className="rounded-xl border border-line/80 bg-panel p-5">
        <div className="flex items-center gap-2">
          <Database aria-hidden className="h-4 w-4 text-accent-soft" />
          <h2 className="text-sm font-bold text-white">Key overrides</h2>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-content-muted">
          Overrides are saved in localStorage and sent as a JSON{' '}
          <code className="font-mono text-[10px] text-accent-soft">x-ae-keys</code> header. Server
          environment variables always remain the fallback.
        </p>
        <Button variant="danger" size="sm" className="mt-4" onClick={onAction} disabled>
          Clear all overrides
        </Button>
      </div>
    </div>
  )
}
