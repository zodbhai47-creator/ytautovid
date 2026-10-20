import { Button, Input } from '@/components/ui'
import { cn } from '@/lib/utils'

export interface ProviderCardProps {
  name: string
  role: string
  mark: string
  tone: string
  envName: string
  baseUrl?: string
  keyPlaceholder?: string
  onTest: () => void
}

export function ProviderCard({
  name,
  role,
  mark,
  tone,
  envName,
  baseUrl,
  keyPlaceholder = 'Server key or paste an override',
  onTest,
}: ProviderCardProps) {
  return (
    <div className="rounded-xl border border-line/80 bg-panel p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-gradient-to-br text-xs font-extrabold text-white',
              tone,
            )}
          >
            {mark}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-white">{name}</h3>
            <p className="truncate text-[11px] text-content-faint">{role}</p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-void/50 px-2 py-1 text-[10px] font-semibold text-content-faint">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-content-faint" />
          Not configured
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {baseUrl ? <Input label="Base URL" defaultValue={baseUrl} disabled /> : null}
        <Input label="API key" type="password" placeholder={keyPlaceholder} disabled />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line/60 pt-3">
        <span className="truncate font-mono text-[10px] text-content-faint">{envName}</span>
        <Button size="sm" variant="secondary" onClick={onTest} disabled>
          Test
        </Button>
      </div>
    </div>
  )
}
