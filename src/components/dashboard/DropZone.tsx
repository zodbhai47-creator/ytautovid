import { useState, type DragEvent, type RefObject } from 'react'
import { FileVideo, Mic, ShieldCheck, Sparkles, UploadCloud } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

export interface DropZoneProps {
  videoInput: RefObject<HTMLInputElement | null>
  voiceInput: RefObject<HTMLInputElement | null>
  onFiles: (fileNames: string[]) => void
}

const formats = ['MP4', 'MOV', 'WebM']

const modes = [
  ['talking-head', 'Talking head'],
  ['voiceover', 'Voiceover + footage'],
] as const

export function DropZone({ videoInput, voiceInput, onFiles }: DropZoneProps) {
  const [dragging, setDragging] = useState(false)
  const [mode, setMode] = useState<'talking-head' | 'voiceover'>('talking-head')

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    const files = Array.from(event.dataTransfer.files)
    if (files.length === 0) return
    onFiles(files.map((file) => file.name))
  }

  return (
    <section
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-2xl border border-dashed p-6 transition duration-200 sm:p-8',
        dragging
          ? 'border-accent bg-accent/[0.07] shadow-glow'
          : 'border-line-bright/70 bg-panel/40 hover:border-accent/40',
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
          <UploadCloud aria-hidden className="h-6 w-6" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="eyebrow">New project</p>
          <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-white">
            {dragging ? 'Drop it — we have it' : 'Drop your footage here'}
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-content-muted">
            A raw video is all you need. Add a separate voiceover and AutoEdit switches to documentary
            mode automatically.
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
            <span className="text-[11px] text-content-faint">up to 4 GB</span>
          </div>
        </div>
      </div>

      <div className="relative mt-6 flex flex-wrap items-center gap-2.5">
        <Button onClick={() => videoInput.current?.click()}>
          <FileVideo aria-hidden className="h-4 w-4" />
          Browse video
        </Button>
        <Button variant="secondary" onClick={() => voiceInput.current?.click()}>
          <Mic aria-hidden className="h-4 w-4" />
          Add voiceover
        </Button>
        <span className="ml-1 inline-flex items-center gap-1.5 text-[11px] text-content-faint">
          <Sparkles aria-hidden className="h-3.5 w-3.5 text-accent-soft" />
          Mode auto-detected
        </span>
      </div>

      <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-4">
        <div className="flex items-center gap-1.5" role="group" aria-label="Project mode">
          {modes.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
              className={cn(
                'rounded-full border px-2.5 py-1 text-[11px] font-semibold transition',
                mode === value
                  ? 'border-accent/50 bg-accent/10 text-accent-soft'
                  : 'border-line bg-transparent text-content-faint hover:text-content',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="flex items-center gap-1.5 text-[11px] text-content-faint">
          <ShieldCheck aria-hidden className="h-3.5 w-3.5 text-success/70" />
          Files stay in your browser
        </p>
      </div>
    </section>
  )
}
