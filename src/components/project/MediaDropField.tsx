import { useRef, useState, type DragEvent } from 'react'
import { FileAudio, FileVideo, UploadCloud, X } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn, formatBytes } from '@/lib/utils'

export interface MediaDropFieldProps {
  kind: 'video' | 'audio'
  label: string
  description: string
  accept: string
  formats: string[]
  files: File[]
  multiple?: boolean
  disabled?: boolean
  onFiles: (files: File[]) => void
  onRemove: (file: File) => void
}

export function MediaDropField({
  kind,
  label,
  description,
  accept,
  formats,
  files,
  multiple = false,
  disabled = false,
  onFiles,
  onRemove,
}: MediaDropFieldProps) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const Icon = kind === 'video' ? FileVideo : FileAudio

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    if (disabled) return
    const dropped = Array.from(event.dataTransfer.files)
    if (dropped.length > 0) onFiles(dropped)
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="field-label mb-0">{label}</p>
        <span className="font-mono text-[10px] text-content-faint">
          {files.length > 0 ? `${files.length} selected` : 'None'}
        </span>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'rounded-xl border border-dashed p-3 transition',
          dragging
            ? 'border-accent bg-accent/[0.07]'
            : 'border-line-bright/70 bg-void/25 hover:border-accent/40',
          disabled && 'pointer-events-none opacity-60',
        )}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-panel-alt text-accent-soft">
            <Icon aria-hidden className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-content">{description}</p>
            <p className="mt-1 font-mono text-[9px] text-content-faint">{formats.join(' · ')}</p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={disabled}
            onClick={() => input.current?.click()}
          >
            <UploadCloud aria-hidden className="h-3.5 w-3.5" />
            Browse {kind === 'video' ? 'video' : 'voiceover'}
          </Button>
        </div>

        {files.length > 0 ? (
          <ul className="mt-3 space-y-1.5">
            {files.map((file) => (
              <li
                key={`${file.name}-${file.size}-${file.lastModified}`}
                className="flex items-center gap-2 rounded-lg border border-line/60 bg-panel/60 px-2.5 py-1.5"
              >
                <Icon aria-hidden className="h-3.5 w-3.5 shrink-0 text-content-faint" />
                <p className="min-w-0 flex-1 truncate text-[11px] font-semibold text-content">
                  {file.name}
                </p>
                <span className="shrink-0 font-mono text-[9px] text-content-faint">
                  {formatBytes(file.size)}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(file)}
                  disabled={disabled}
                  aria-label={`Remove ${file.name}`}
                  className="rounded p-1 text-content-faint transition hover:bg-white/5 hover:text-danger disabled:opacity-40"
                >
                  <X aria-hidden className="h-3 w-3" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        aria-label={`Choose ${label.toLowerCase()}`}
        onChange={(event) => {
          const picked = Array.from(event.target.files ?? [])
          if (picked.length > 0) onFiles(picked)
          event.target.value = ''
        }}
      />
    </div>
  )
}
