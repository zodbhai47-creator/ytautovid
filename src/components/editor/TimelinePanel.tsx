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
import type { Timeline } from '@/types/timeline'
import { cn, formatTime } from '@/lib/utils'

const baseTracks = [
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
  timeline?: Timeline
}

export function TimelinePanel({ onAction, timeline }: TimelinePanelProps) {
  const duration = timeline?.duration ?? 30
  const ticks = Array.from({ length: 5 }, (_, index) => (duration / 4) * index)
  const main = timeline?.tracks.find((track) => track.type === 'main')?.items ?? []
  const broll = timeline?.tracks.find((track) => track.type === 'broll')?.items ?? []
  const graphics = timeline?.tracks.find((track) => track.type === 'graphics')?.items ?? []
  const maps = timeline?.tracks.find((track) => track.type === 'maps')?.items ?? []

  const blocks = (track: string) => {
    if (!timeline) return null
    if (track === 'Main') {
      return main.map((item) => ({ id: item.id, start: item.start, end: item.end, tone: 'bg-white/25 border-white/30' }))
    }
    if (track === 'B-roll') {
      return broll.map((item) => ({
        id: item.id,
        start: item.start,
        end: item.end,
        tone: 'bg-emerald-400/25 border-emerald-300/30',
      }))
    }
    if (track === 'Graphics') {
      return graphics.map((item) => ({
        id: item.id,
        start: item.start,
        end: item.end,
        tone: 'bg-fuchsia-400/25 border-fuchsia-300/30',
      }))
    }
    if (track === 'Maps') {
      return maps.map((item) => ({
        id: item.id,
        start: item.start,
        end: item.end,
        tone: 'bg-sky-400/25 border-sky-300/30',
      }))
    }
    if (track === 'Captions') {
      return timeline.captions.groups.map((group) => ({
        id: group.id,
        start: group.start,
        end: group.end,
        tone: 'bg-amber-400/25 border-amber-300/30',
      }))
    }
    if (track === 'Voice') {
      return [{ id: 'voice', start: 0, end: timeline.duration, tone: 'bg-accent/20 border-accent/30' }]
    }
    if (track === 'Music' && timeline.audio.music) {
      return [{ id: 'music', start: 0, end: timeline.duration, tone: 'bg-indigo-400/25 border-indigo-300/30' }]
    }
    if (track === 'SFX') {
      return timeline.audio.sfx.map((sfx) => ({
        id: sfx.id,
        start: sfx.at,
        end: Math.min(timeline.duration, sfx.at + 0.35),
        tone: 'bg-rose-400/30 border-rose-300/30',
      }))
    }
    return []
  }

  return (
    <div className="h-[272px] shrink-0 border-t border-line/70 bg-panel/40">
      <div className="flex h-9 items-center justify-between gap-3 border-b border-line/60 px-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Zoom out"
            className="rounded p-1 text-content-faint transition hover:bg-white/5 hover:text-content"
          >
            <ZoomOut aria-hidden className="h-3.5 w-3.5" />
          </button>
          <span className="w-10 text-center font-mono text-[10px] text-content-faint">100%</span>
          <button
            type="button"
            aria-label="Zoom in"
            className="rounded p-1 text-content-faint transition hover:bg-white/5 hover:text-content"
          >
            <ZoomIn aria-hidden className="h-3.5 w-3.5" />
          </button>
          <span aria-hidden className="mx-1 h-4 w-px bg-line" />
          <button
            type="button"
            onClick={onAction}
            aria-label="Split at playhead"
            className="rounded p-1 text-content-faint transition hover:bg-white/5 hover:text-content"
          >
            <Scissors aria-hidden className="h-3.5 w-3.5" />
          </button>
        </div>
        <p className="text-[10px] text-content-faint">
          {timeline
            ? `${main.length} main · ${broll.length} b-roll · ${graphics.length} graphics · ${maps.length} maps`
            : 'No timeline yet'}
        </p>
      </div>

      <div className="flex h-[calc(100%-2.25rem)] overflow-hidden">
        <div className="w-[92px] shrink-0 border-r border-line/60">
          <div className="h-6 border-b border-line/40" />
          {baseTracks.map((track) => {
            const Icon = track.icon
            return (
              <div key={track.name} className="flex h-[25px] items-center gap-1.5 border-b border-line/30 px-2.5">
                <Icon aria-hidden className={cn('h-3 w-3', track.tint)} />
                <span className="truncate text-[10px] font-medium text-content-muted">{track.name}</span>
              </div>
            )
          })}
        </div>

        <div className="relative min-w-0 flex-1 overflow-hidden">
          <div className="flex h-6 items-center border-b border-line/40">
            {ticks.map((tick, index) => (
              <span
                key={`${tick}-${index}`}
                className="flex-1 border-l border-line/30 pl-1 font-mono text-[9px] text-content-faint first:border-l-0"
              >
                {formatTime(tick)}
              </span>
            ))}
          </div>

          {baseTracks.map((track) => {
            const trackBlocks = blocks(track.name)
            return (
              <div
                key={track.name}
                className={cn(
                  'relative flex h-[25px] items-center border-b border-line/30 px-1',
                  track.name === 'Main' && 'bg-white/[0.015]',
                )}
              >
                {trackBlocks && trackBlocks.length > 0 ? (
                  trackBlocks.map((block) => (
                    <span
                      key={block.id}
                      title={`${formatTime(block.start)} – ${formatTime(block.end)}`}
                      className={cn('absolute inset-y-1 rounded border', block.tone)}
                      style={{
                        left: `${(block.start / duration) * 100}%`,
                        width: `${Math.max(0.35, ((block.end - block.start) / duration) * 100)}%`,
                      }}
                    />
                  ))
                ) : (
                  <span aria-hidden className="h-[7px] w-full rounded-full border border-dashed border-line/30" />
                )}
              </div>
            )
          })}

          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-10 w-px bg-accent">
            <span className="absolute -left-[5px] top-0 h-2.5 w-2.5 rotate-45 rounded-sm bg-accent" />
          </div>
        </div>
      </div>
    </div>
  )
}
