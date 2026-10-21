import { Database, HardDrive, Trash2 } from 'lucide-react'
import { Button, Skeleton, Tooltip } from '@/components/ui'
import type { LibraryStorage } from '@/lib/libraryStats'
import { formatBytes } from '@/lib/utils'

export interface LibraryStoragePanelProps {
  storage: LibraryStorage | null
  clearingStock: boolean
  onClearStock: () => void
}

export function LibraryStoragePanel({
  storage,
  clearingStock,
  onClearStock,
}: LibraryStoragePanelProps) {
  const usage = storage?.usage ?? 0
  const quota = storage?.quota ?? 0
  const percent = quota > 0 ? Math.min(100, (usage / quota) * 100) : 0
  const rows = [
    { label: 'Source media', bytes: storage?.uploads ?? 0, dot: 'bg-accent' },
    { label: 'Generated audio', bytes: storage?.derived ?? 0, dot: 'bg-success' },
    { label: 'Saved exports', bytes: storage?.exports ?? 0, dot: 'bg-warning' },
    { label: 'Stock cache', bytes: storage?.stock ?? 0, dot: 'bg-sky-400' },
    { label: 'Browser metadata', bytes: storage?.metadata ?? 0, dot: 'bg-line-bright' },
  ]

  return (
    <div className="panel p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HardDrive aria-hidden className="h-4 w-4 text-accent-soft" />
          <h2 className="text-sm font-bold text-white">Browser storage</h2>
        </div>
        {storage ? (
          <span className="font-mono text-[10px] text-content-faint">{percent.toFixed(1)}%</span>
        ) : (
          <Skeleton className="h-3 w-9" />
        )}
      </div>

      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-line"
        role="progressbar"
        aria-label="Browser storage used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={storage ? Math.round(percent) : undefined}
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-500"
          style={{ width: `${percent > 0 ? Math.max(percent, 0.75) : 0}%` }}
        />
      </div>

      <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-content-faint">
        <span>{formatBytes(usage)} used</span>
        <span>{quota > 0 ? `${formatBytes(quota)} quota` : 'quota unavailable'}</span>
      </div>

      {storage ? (
        <ul className="mt-4 space-y-2" aria-label="Storage breakdown">
          {rows.map((row) => (
            <li key={row.label} className="flex items-center justify-between gap-3 text-[11px]">
              <span className="flex min-w-0 items-center gap-2 text-content-muted">
                <span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${row.dot}`} />
                <span className="truncate">{row.label}</span>
              </span>
              <span className="shrink-0 font-mono text-[10px] text-content-faint">
                {formatBytes(row.bytes)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 space-y-2">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-3 w-full" />
          ))}
        </div>
      )}

      <p className="mt-4 text-[11px] leading-relaxed text-content-faint">
        Uploads, timelines, cached stock media and exports live in IndexedDB. Clearing browser data
        deletes them permanently.
      </p>

      <Tooltip label="Removes cached stock files only; projects and exports stay intact." className="mt-4 w-full">
        <Button
          size="sm"
          variant="secondary"
          className="w-full"
          isLoading={clearingStock}
          onClick={onClearStock}
        >
          <Trash2 aria-hidden className="h-3.5 w-3.5" />
          Clear stock cache
        </Button>
      </Tooltip>
      <p className="mt-1.5 text-center font-mono text-[9px] text-content-faint">
        {storage
          ? `${storage.stockCount} cached file${storage.stockCount === 1 ? '' : 's'} · ${formatBytes(storage.stock)}`
          : 'Reading cache…'}
      </p>
    </div>
  )
}

export function LocalOnlyNote() {
  return (
    <div className="rounded-xl border border-line/60 bg-panel/40 p-4">
      <div className="flex items-center gap-2">
        <Database aria-hidden className="h-3.5 w-3.5 text-content-faint" />
        <p className="text-[11px] font-bold uppercase tracking-wider text-content-muted">
          Local-only by design
        </p>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-content-faint">
        Projects do not sync between devices. Cloud sync can be added later without changing the
        timeline format.
      </p>
    </div>
  )
}
