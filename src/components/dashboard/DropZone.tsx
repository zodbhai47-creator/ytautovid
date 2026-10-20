import { useState, type DragEvent } from 'react'
import { FileAudio, FileVideo, Loader2, ShieldCheck, Sparkles, UploadCloud } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

export interface DropZoneProps {
  onFiles: (files: File[]) => void
  onBrowseVideo: () => void
  onBrowseVoiceover: () => void
  disabled?: boolean
  busyLabel?: string | null
}

const formats = ['MP4', 'MOV', 'WebM', 'MP3', 'WAV', 'M4A', 'OGG']

export function DropZone({
  onFiles,
  onBrowseVideo,
  onBrowseVoiceover,
  disabled = false,
  busyLabel = null,
}: DropZoneProps) {
  const [dragging, setDragging] = useState(false)

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    if (disabled) return
    const files = Array.from(event.dataTransfer.files)
    if (files.length === 0) return
    onFiles(files)
  }

  return (
    <section
      onDragOver={(event) => {
        event.preventDefault()
        if (!disabled) setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      aria-disabled={disabled || undefined}
      aria-busy={busyLabel ? true : undefined}
      className={cn(
        'relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-2xl border border-dashed p-6 transition duration-200 sm:p-8',
        dragging
          ? 'border-accent bg-accent/[0.07] shadow-glow'
          : 'border-line-bright/70 bg-panel/40 hover:border-accent/40',
        disabled && 'pointer-events-none opacity-60',
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-accent/[0.12] blur-[80px]"
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-dots opacity-[0.35]" />

      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
        <span
          className={cn(
            'flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border transition',
            dragging
              ? 'scale-105 border-accent/60 bg-accent/15 text-accent-soft'
              : 'border-accent/30 bg-accent/10 text-accent-soft',
          )}
        >
          {busyLabel ? (
            <Loader2 aria-hidden className="h-6 w-6 animate-spin" />
          ) : (
            <UploadCloud aria-hidden className="h-6 w-6" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="eyebrow">New project</p>
          <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-white">
            {busyLabel ? busyLabel : dragging ? 'Drop it — we have it' : 'Drop footage or a voiceover'}
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-content-muted">
            Video opens the talking-head flow. Audio on its own creates a voiceover project with
            stock visuals. You can add both together.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {formats.map((format) => (
              <span
                key={format}
                className="rounded-md border border-line bg-void/50 px-2 py-1 font-mono text-[10px] text-content-faint"
              >
                {format}
              </span>
            ))}
            <span className="text-[11px] text-content-faint">up to 4 GB each</span>
          </div>
        </div>
      </div>

      <div className="relative mt-6 flex flex-wrap items-center gap-2.5">
        <Button onClick={onBrowseVideo} disabled={disabled}>
          <FileVideo aria-hidden className="h-4 w-4" />
          Browse video
        </Button>
        <Button variant="secondary" onClick={onBrowseVoiceover} disabled={disabled}>
          <FileAudio aria-hidden className="h-4 w-4" />
          Browse voiceover
        </Button>
        <span className="ml-1 inline-flex items-center gap-1.5 text-[11px] text-content-faint">
          <Sparkles aria-hidden className="h-3.5 w-3.5 text-accent-soft" />
          Style applied after upload
        </span>
      </div>

      <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-4">
        <p className="flex items-center gap-1.5 text-[11px] text-content-faint">
          <ShieldCheck aria-hidden className="h-3.5 w-3.5 text-success/70" />
          Files stay in your browser
        </p>
        <p className="font-mono text-[10px] text-content-faint">Ingest runs locally</p>
      </div>
    </section>
  )
}
