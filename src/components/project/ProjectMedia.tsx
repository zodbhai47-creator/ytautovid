import { FileAudio, Film, Loader2, Play, Plus, Trash2 } from 'lucide-react'
import type { StoredAsset } from '@/lib/db'
import { Button, Card, CardBody, CardHeader } from '@/components/ui'
import { cn, formatBytes, formatTime } from '@/lib/utils'

export interface ProjectMediaProps {
  assets: StoredAsset[]
  busyLabel: string | null
  onAddVideo: () => void
  onAddAudio: () => void
  onPreview: (asset: StoredAsset) => void
  onRemove: (asset: StoredAsset) => void
}

function resolution(asset: StoredAsset): string | null {
  if (!asset.width || !asset.height) return null
  return `${asset.width}×${asset.height}`
}

export function ProjectMedia({
  assets,
  busyLabel,
  onAddVideo,
  onAddAudio,
  onPreview,
  onRemove,
}: ProjectMediaProps) {
  const cover = assets.find((asset) => asset.kind === 'video') ?? assets[0]

  return (
    <Card>
      <CardHeader
        icon={Film}
        title="Source media"
        description="Uploaded files live in this browser's IndexedDB."
        action={
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="secondary" onClick={onAddVideo} disabled={Boolean(busyLabel)}>
              <Plus aria-hidden className="h-3.5 w-3.5" />
              Footage
            </Button>
            <Button size="sm" variant="ghost" onClick={onAddAudio} disabled={Boolean(busyLabel)}>
              <FileAudio aria-hidden className="h-3.5 w-3.5" />
              Audio
            </Button>
          </div>
        }
      />

      <CardBody className="space-y-4">
        {busyLabel ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-accent-soft"
          >
            <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" />
            <span className="truncate">{busyLabel}</span>
          </div>
        ) : null}

        {cover ? (
          <button
            type="button"
            onClick={() => onPreview(cover)}
            className="group relative block w-full overflow-hidden rounded-xl border border-line/70 bg-void focus-visible:outline-none"
            aria-label={`Preview ${cover.name}`}
          >
            <div className="aspect-video w-full">
              {cover.thumbnail ? (
                <img src={cover.thumbnail} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,rgba(124,58,237,0.22),transparent_60%)]">
                  <Film aria-hidden className="h-8 w-8 text-content-faint" />
                </div>
              )}
            </div>
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void/80 via-transparent to-transparent" />
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur transition group-hover:scale-105 group-hover:border-white/30">
                <Play aria-hidden className="ml-0.5 h-5 w-5" />
              </span>
            </span>
            <span className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
              <span className="truncate rounded border border-white/10 bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold text-content">
                {cover.name}
              </span>
              <span className="shrink-0 rounded border border-white/10 bg-black/65 px-1.5 py-0.5 font-mono text-[10px] text-content">
                {formatTime(cover.duration ?? 0)}
              </span>
            </span>
          </button>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-void/30 px-5 py-10 text-center">
            <Film aria-hidden className="h-6 w-6 text-content-faint" />
            <p className="text-xs font-semibold text-content">No media yet</p>
            <p className="text-[11px] text-content-faint">Add footage to start the pipeline.</p>
          </div>
        )}

        {assets.length > 0 ? (
          <ul className="space-y-1.5">
            {assets.map((asset) => (
              <li
                key={asset.id}
                className="flex items-center gap-3 rounded-lg border border-line/60 bg-void/30 px-2.5 py-2"
              >
                <button
                  type="button"
                  onClick={() => onPreview(asset)}
                  className="relative h-11 w-[4.5rem] shrink-0 overflow-hidden rounded-md border border-line/60 bg-black focus-visible:outline-none"
                  aria-label={`Preview ${asset.name}`}
                >
                  {asset.thumbnail ? (
                    <img src={asset.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-content-faint">
                      {asset.kind === 'audio' ? (
                        <FileAudio aria-hidden className="h-4 w-4" />
                      ) : (
                        <Film aria-hidden className="h-4 w-4" />
                      )}
                    </span>
                  )}
                  <span className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition hover:opacity-100">
                    <Play aria-hidden className="h-3.5 w-3.5 text-white" />
                  </span>
                </button>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-content">{asset.name}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 font-mono text-[10px] text-content-faint">
                    <span className={cn('uppercase', asset.kind === 'audio' ? 'text-accent-soft' : undefined)}>
                      {asset.kind === 'audio' ? 'Audio' : 'Video'}
                    </span>
                    <span aria-hidden>·</span>
                    <span>{formatBytes(asset.size)}</span>
                    <span aria-hidden>·</span>
                    <span>{formatTime(asset.duration ?? 0)}</span>
                    {resolution(asset) ? (
                      <>
                        <span aria-hidden>·</span>
                        <span>{resolution(asset)}</span>
                      </>
                    ) : null}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onRemove(asset)}
                  aria-label={`Remove ${asset.name}`}
                  className="rounded p-1.5 text-content-faint transition hover:bg-danger/10 hover:text-danger"
                >
                  <Trash2 aria-hidden className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </CardBody>
    </Card>
  )
}
