import { Check, Download, FileVideo, Loader2, Trash2 } from 'lucide-react'
import type { LibraryExport } from '@/lib/libraryExports'
import { cn, formatBytes, formatRelative } from '@/lib/utils'

export interface ExportCardProps {
  item: LibraryExport
  selectable?: boolean
  selected?: boolean
  downloading?: boolean
  onSelect?: (item: LibraryExport) => void
  onOpen?: (item: LibraryExport) => void
  onDownload?: (item: LibraryExport) => void
  onDelete?: (item: LibraryExport) => void
  className?: string
}

export function ExportCard({
  item,
  selectable = false,
  selected = false,
  downloading = false,
  onSelect,
  onOpen,
  onDownload,
  onDelete,
  className,
}: ExportCardProps) {
  const format = item.format.toUpperCase()

  const content = (
    <>
      <div className="relative flex aspect-video items-center justify-center overflow-hidden border-b border-line/60 bg-[radial-gradient(circle_at_35%_20%,rgba(124,58,237,0.18),transparent_62%)]">
        <div className="flex flex-col items-center gap-2 text-content-faint">
          <FileVideo aria-hidden className="h-8 w-8" />
          <span className="rounded border border-line bg-black/45 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-content-muted">
            {format}
          </span>
        </div>
        <span className="absolute bottom-2 left-2.5 rounded border border-white/10 bg-black/65 px-1.5 py-0.5 font-mono text-[10px] text-content-muted">
          {item.size > 0 ? formatBytes(item.size) : 'Size unknown'}
        </span>
      </div>

      <div className="p-4">
        <h3 className="truncate pr-16 text-sm font-bold text-white">{item.projectName}</h3>
        <p className="mt-1.5 truncate text-[10px] text-content-faint">
          Saved {formatRelative(item.createdAt)} · {format}
        </p>
      </div>
    </>
  )

  return (
    <article
      className={cn(
        'group relative overflow-hidden rounded-xl border bg-panel transition duration-200',
        'hover:-translate-y-0.5 hover:border-line-bright hover:shadow-panel',
        selected ? 'border-accent/70 ring-2 ring-accent/25' : 'border-line/80',
        className,
      )}
    >
      <button
        type="button"
        onClick={() => (selectable ? onSelect?.(item) : onOpen?.(item))}
        aria-label={
          selectable
            ? selected
              ? `Deselect ${item.projectName} ${format} export`
              : `Select ${item.projectName} ${format} export`
            : `Open ${item.projectName}`
        }
        aria-pressed={selectable ? selected : undefined}
        className="block w-full text-left"
      >
        {content}
      </button>

      {selectable ? (
        <span
          aria-hidden
          className={cn(
            'pointer-events-none absolute left-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-md border shadow',
            selected
              ? 'border-accent bg-accent text-white'
              : 'border-white/30 bg-black/60 text-transparent',
          )}
        >
          <Check className="h-3.5 w-3.5" />
        </span>
      ) : (
        <div className="absolute right-2.5 top-2.5 flex items-center gap-1">
          {onDownload ? (
            <button
              type="button"
              onClick={() => onDownload(item)}
              disabled={downloading}
              aria-label={`Download ${item.projectName} ${format}`}
              title={`Download ${format}`}
              className="rounded-md border border-white/10 bg-black/60 p-1.5 text-content-faint backdrop-blur transition hover:border-accent/50 hover:bg-accent/20 hover:text-white disabled:opacity-60"
            >
              {downloading ? (
                <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download aria-hidden className="h-3.5 w-3.5" />
              )}
            </button>
          ) : null}
          {onDelete ? (
            <button
              type="button"
              onClick={() => onDelete(item)}
              aria-label={`Delete ${item.projectName} ${format} export`}
              title={`Delete ${format} export`}
              className="rounded-md border border-white/10 bg-black/60 p-1.5 text-content-faint backdrop-blur transition hover:border-danger/40 hover:bg-danger/20 hover:text-danger"
            >
              <Trash2 aria-hidden className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      )}
    </article>
  )
}
