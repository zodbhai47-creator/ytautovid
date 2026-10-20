import { useMemo, type CSSProperties } from 'react'
import { Maximize2, Minimize2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { formatTimecode } from '@/lib/utils'

interface PlayerControlsProps {
  time: number
  duration: number
  fps: number
  rate: number
  muted: boolean
  fullscreen: boolean
  onSeek: (time: number) => void
  onTogglePlay: () => void
  onRestart: () => void
  onToggleMute: () => void
  onToggleFullscreen: () => void
}

export function PlayerControls({
  time,
  duration,
  fps,
  rate,
  muted,
  fullscreen,
  onSeek,
  onTogglePlay,
  onRestart,
  onToggleMute,
  onToggleFullscreen,
}: PlayerControlsProps) {
  const playing = rate !== 0
  const fill = `${Math.min(100, (time / Math.max(0.1, duration)) * 100).toFixed(2)}%`
  const sliderStyle = useMemo(() => ({ '--ae-fill': fill }) as CSSProperties, [fill])

  return (
    <div className="absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-3 pb-2.5 pt-8">
      <input
        type="range"
        min={0}
        max={duration}
        step={0.01}
        value={time}
        onChange={(event) => onSeek(Number(event.target.value))}
        className="ae-range"
        style={sliderStyle}
        aria-label="Player playhead"
      />
      <div className="mt-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={playing ? 'Pause' : 'Play'}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
          >
            {playing ? (
              <Pause aria-hidden className="h-3.5 w-3.5" />
            ) : (
              <Play aria-hidden className="h-3.5 w-3.5 translate-x-px" />
            )}
          </button>
          <button
            type="button"
            onClick={onRestart}
            aria-label="Restart"
            className="rounded p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw aria-hidden className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono text-[10px] text-white/80 sm:text-[11px]">
            {formatTimecode(time, fps)}{' '}
            <span className="text-white/40">/ {formatTimecode(duration, fps)}</span>
          </span>
          {rate < 0 ? (
            <span className="rounded border border-accent/40 bg-accent/15 px-1 py-0.5 font-mono text-[9px] text-accent-soft">
              J · −2×
            </span>
          ) : rate > 1 ? (
            <span className="rounded border border-accent/40 bg-accent/15 px-1 py-0.5 font-mono text-[9px] text-accent-soft">
              L · {rate}×
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          <span className="mr-1 hidden font-mono text-[9px] text-white/35 sm:inline">J K L · Space</span>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="rounded p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            {muted ? <VolumeX aria-hidden className="h-3.5 w-3.5" /> : <Volume2 aria-hidden className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            className="rounded p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            {fullscreen ? (
              <Minimize2 aria-hidden className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 aria-hidden className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
