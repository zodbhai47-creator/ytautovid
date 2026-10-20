import {
  AudioLines,
  Captions,
  Film,
  Layers,
  Map as MapIcon,
  Music,
  Scissors,
  Shapes,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const tracks = [
  { name: 'Graphics', icon: Shapes, tint: 'text-fuchsia-300/80' },
  { name: 'Maps', icon: MapIcon, tint: 'text-sky-300/80' },
  { name: 'B-roll', icon: Layers, tint: 'text-emerald-300/80' },
  { name: 'Main', icon: Film, tint: 'text-white/80' },
  { name: 'Captions', icon: Captions, tint: 'text-amber-300/80' },
  { name: 'Voice', icon: AudioLines, tint: 'text-accent-soft' },
  { name: 'Music', icon: Music, tint: 'text-indigo-300/80' },
  { name: 'SFX', icon: Sparkles, tint: 'text-rose-300/80' },
]

export interface TimelinePanelProps {
  onAction: () => void
}

export function TimelinePanel({ onAction }: TimelinePanelProps) {
  return (
    <div className="h-[272px] shrink-0 border-t border-line/70 bg-panel/40">
      <div className="flex h-9 items-center justify-between gap-3 border-b border-line/60 px-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Zoom out"
            className="rounded p-1 text-content-faint transition hover:bg-white/5 hover:text-content"
          >
            <ZoomOut className="h-3.5 w-3.5" aria-hidden />
          </button>
          <span className="w-10 text-center font-mono text-[10px] text-content-faint">100%</span>
          <button
            type="button"
            aria-label="Zoom in"
            className="rounded p-1 text-content-faint transition hover:bg-white/5 hover:text-content"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden />
          </button>
          <span aria-hidden className="mx-1 h-4 w-px bg-line" />
          <button
            type="button"
            onClick={onAction}
            aria-label="Split at playhead"
            className="rounded p-1 text-content-faint transition hover:bg-white/5 hover:text-content"
          >
            <Scissors className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
        <p className="text-[10px] text-content-faint">
          Ctrl+wheel to zoom · <span className="kbd">N</span> snapping
        </p>
      </div>

      <div className="flex h-[calc(100%-2.25rem)] overflow-hidden">
        <div className="w-[92px] shrink-0 border-r border-line/60">
          <div className="h-6 border-b border-line/40" />
          {tracks.map((track) => {
            const Icon = track.icon
            return (
              <div
                key={track.name}
                className="flex h-[25px] items-center gap-1.5 border-b border-line/30 px-2.5"
              >
                <Icon aria-hidden className={cn('h-3 w-3', track.tint)} />
                <span className="truncate text-[10px] font-medium text-content-muted">{track.name}</span>
              </div>
            )
          })}
        </div>

        <div className="relative min-w-0 flex-1 overflow-hidden">
          <div className="flex h-6 items-center border-b border-line/40">
            {['0:00', '0:05', '0:10', '0:15', '0:20', '0:25', '0:30'].map((label) => (
              <span
                key={label}
                className="flex-1 border-l border-line/30 pl-1 font-mono text-[9px] text-content-faint first:border-l-0"
              >
                {label}
              </span>
            ))}
          </div>

          {tracks.map((track, index) => (
            <div
              key={track.name}
              className={cn(
                'flex h-[25px] items-center border-b border-line/30 px-2',
                index === 3 && 'bg-white/[0.015]',
              )}
            >
              <span aria-hidden className="h-[7px] w-full rounded-full border border-dashed border-line/30" />
            </div>
          ))}

          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-10 w-px bg-accent">
            <span className="absolute -left-[5px] top-0 h-2.5 w-2.5 rotate-45 rounded-sm bg-accent" />
          </div>
        </div>
      </div>
    </div>
  )
}
