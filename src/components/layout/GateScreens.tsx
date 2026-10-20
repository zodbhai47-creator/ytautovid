import { Clapperboard, ServerOff, Terminal } from 'lucide-react'
import { Button } from '@/components/ui'

export function Splash() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center gap-5 bg-void px-6"
    >
      <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/40 bg-accent/10 shadow-glow">
        <Clapperboard aria-hidden className="h-6 w-6 text-accent-soft" />
        <span className="absolute inset-0 animate-pulse-soft rounded-2xl ring-1 ring-accent/40" />
      </div>
      <div className="text-center">
        <p className="text-sm font-bold text-white">AutoEdit Studio</p>
        <p className="mt-1 text-xs text-content-muted">Checking access…</p>
      </div>
      <div className="h-1 w-40 overflow-hidden rounded-full bg-line">
        <div className="h-full w-1/3 animate-shimmer rounded-full bg-accent/70" />
      </div>
    </div>
  )
}

export interface ServiceUnavailableProps {
  reason: string | null
  onRetry: () => void
}

export function ServiceUnavailable({ reason, onRetry }: ServiceUnavailableProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-void px-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-panel p-6 shadow-panel">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-panel-alt text-content-muted">
          <ServerOff aria-hidden className="h-5 w-5" />
        </span>
        <h1 className="mt-4 text-xl font-extrabold text-white">The API is not running</h1>
        <p className="mt-2 text-sm leading-relaxed text-content-muted">
          AutoEdit Studio keeps API keys on the server. The static dev server cannot serve the password
          gate or the provider layer.
        </p>

        {reason ? (
          <p className="mt-3 rounded-lg border border-line/80 bg-void/60 p-3 text-xs leading-relaxed text-content-faint">
            {reason}
          </p>
        ) : null}

        <div className="mt-4 flex items-center gap-2 rounded-lg border border-line/80 bg-void/60 px-3 py-2.5 font-mono text-xs text-content-muted">
          <Terminal aria-hidden className="h-3.5 w-3.5 text-accent-soft" />
          npx vercel dev
        </div>

        <Button className="mt-5 w-full" onClick={onRetry}>
          Retry connection
        </Button>
      </div>
    </div>
  )
}
