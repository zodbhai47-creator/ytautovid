import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Database, HardDrive, KeyRound } from 'lucide-react'
import { Button, ConfirmDialog, useToast } from '@/components/ui'
import { clearOverrides, useOverrides } from '@/lib/keys'

export function StoragePanel() {
  const navigate = useNavigate()
  const toast = useToast()
  const overrides = useOverrides()
  const names = Object.keys(overrides).sort()
  const [confirmOpen, setConfirmOpen] = useState(false)

  const handleClear = () => {
    clearOverrides()
    setConfirmOpen(false)
    toast({
      title: 'Overrides cleared',
      description: 'Server environment keys apply again. The AI cascade is unchanged.',
      variant: 'success',
    })
  }

  const visible = names.slice(0, 6)
  const hidden = names.length - visible.length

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
        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          onClick={() => navigate('/library')}
        >
          Manage stock cache
        </Button>
        <p className="mt-2 text-[10px] text-content-faint">
          Cached stock files and the real storage breakdown are in the Library.
        </p>
      </div>

      <div className="rounded-xl border border-line/80 bg-panel p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database aria-hidden className="h-4 w-4 text-accent-soft" />
            <h2 className="text-sm font-bold text-white">Key overrides</h2>
          </div>
          <span className="rounded-full border border-line bg-void/50 px-2 py-1 font-mono text-[10px] text-content-faint">
            {names.length} saved
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-content-muted">
          Overrides live in localStorage and travel as a JSON{' '}
          <code className="font-mono text-[10px] text-accent-soft">x-ae-keys</code> header. The server
          environment always remains the fallback.
        </p>

        {names.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {visible.map((name) => (
              <span
                key={name}
                className="inline-flex items-center gap-1 rounded-md border border-line bg-void/50 px-1.5 py-0.5 font-mono text-[10px] text-content-faint"
              >
                <KeyRound aria-hidden className="h-2.5 w-2.5" />
                {name}
              </span>
            ))}
            {hidden > 0 ? (
              <span className="rounded-md border border-line bg-void/50 px-1.5 py-0.5 font-mono text-[10px] text-content-faint">
                +{hidden} more
              </span>
            ) : null}
          </div>
        ) : (
          <p className="mt-3 rounded-lg border border-line/70 bg-void/40 px-3 py-2.5 text-[11px] text-content-faint">
            No browser overrides. Every provider uses the server configuration.
          </p>
        )}

        <Button
          variant="danger"
          size="sm"
          className="mt-4"
          onClick={() => setConfirmOpen(true)}
          disabled={names.length === 0}
        >
          Clear all overrides
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Clear key overrides?"
        description={`Removes ${names.length} saved value${names.length === 1 ? '' : 's'} from this browser. Server keys are not touched.`}
        confirmLabel="Clear overrides"
        onConfirm={handleClear}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
