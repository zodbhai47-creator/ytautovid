import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Maximize2, Minimize2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import type { Timeline } from '@/types/timeline'
import type { FrameSource } from '@/lib/hm/source'
import { renderFrame } from '@/lib/hm/renderFrame'
import { cn, formatTimecode } from '@/lib/utils'

export interface PlayerProps {
  timeline: Timeline
  sources: FrameSource
  /** Optional voice/mix track. Video clips are always previewed muted. */
  audioUrl?: string
  className?: string
}

function clampRate(value: number): number {
  return Math.max(0.25, Math.min(4, value))
}

export function Player({ timeline, sources, audioUrl, className }: PlayerProps) {
  const shellRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const timeRef = useRef(0)
  const rateRef = useRef(0)
  const mutedRef = useRef(false)
  const dirtyRef = useRef(true)
  const controlsRef = useRef({ seek: (_value: number) => undefined as void, setRate: (_value: number) => undefined as void })
  const [time, setTime] = useState(0)
  const [rate, setRateState] = useState(0)
  const [muted, setMuted] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  const duration = Math.max(0.1, timeline.duration)
  const playing = rate !== 0
  const fill = `${Math.min(100, (time / duration) * 100).toFixed(2)}%`
  const sliderStyle = useMemo(() => ({ '--ae-fill': fill }) as CSSProperties, [fill])

  const setRate = (value: number) => {
    if (value > 0 && timeRef.current >= duration - 0.02) {
      timeRef.current = 0
      setTime(0)
      if (audioRef.current) audioRef.current.currentTime = 0
    }
    rateRef.current = value
    setRateState(value)
    dirtyRef.current = true
  }

  const seek = (value: number) => {
    const next = Math.max(0, Math.min(duration, value))
    timeRef.current = next
    setTime(next)
    dirtyRef.current = true
    const audio = audioRef.current
    if (audio) audio.currentTime = next
  }

  useEffect(() => {
    controlsRef.current = { seek, setRate }
  })

  useEffect(() => {
    const style = timeline.captions.style
    let alive = true
    void document.fonts
      .load(`${style.weight} ${style.size}px "${style.font}", Montserrat`)
      .then(() => {
        if (alive) dirtyRef.current = true
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [timeline.captions.style])

  useEffect(() => {
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFullscreen)
    return () => document.removeEventListener('fullscreenchange', onFullscreen)
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return
      }
      if (event.code === 'Space') {
        event.preventDefault()
        const next = rateRef.current === 0 ? 1 : 0
        controlsRef.current.setRate(next)
      } else if (event.code === 'KeyJ') {
        event.preventDefault()
        controlsRef.current.setRate(-2)
      } else if (event.code === 'KeyK') {
        event.preventDefault()
        controlsRef.current.setRate(0)
      } else if (event.code === 'KeyL') {
        event.preventDefault()
        controlsRef.current.setRate(1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    let frame = 0
    let last = performance.now()
    let lastReact = 0
    let lastPausedDraw = 0

    const tick = (now: number) => {
      const delta = Math.min(0.25, (now - last) / 1000)
      last = now
      const currentRate = rateRef.current

      if (currentRate !== 0) {
        let next = timeRef.current + delta * currentRate
        if (next >= duration) {
          next = duration
          rateRef.current = 0
          setRateState(0)
        } else if (next <= 0) {
          next = 0
          rateRef.current = 0
          setRateState(0)
        }
        timeRef.current = next
        if (now - lastReact > 1000 / 30) {
          setTime(next)
          lastReact = now
        }
      }

      const shouldDraw =
        currentRate !== 0 || dirtyRef.current || now - lastPausedDraw > 250
      if (shouldDraw) {
        const canvas = canvasRef.current
        const ctx = canvas?.getContext('2d')
        if (ctx) {
          sources.prepare?.(timeRef.current, currentRate !== 0, currentRate)
          renderFrame(ctx, timeline, timeRef.current, sources)
        }
        dirtyRef.current = false
        lastPausedDraw = now
      }

      const audio = audioRef.current
      if (audio) {
        audio.muted = mutedRef.current
        if (currentRate > 0) {
          audio.playbackRate = clampRate(currentRate)
          if (Math.abs(audio.currentTime - timeRef.current) > 0.3) {
            audio.currentTime = Math.min(timeRef.current, duration)
          }
          if (audio.paused) void audio.play().catch(() => undefined)
        } else if (!audio.paused) {
          audio.pause()
        }
      }

      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [duration, sources, timeline])

  useEffect(() => {
    mutedRef.current = muted
  }, [muted])

  // Paint a first frame even when the tab is backgrounded and rAF is paused.
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    sources.prepare?.(timeRef.current, false, 0)
    renderFrame(ctx, timeline, timeRef.current, sources)
    dirtyRef.current = false
  }, [sources, timeline])

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await shellRef.current?.requestFullscreen()
    } catch {
      // Fullscreen can be blocked by an embedding frame; playback continues.
    }
  }

  return (
    <div
      ref={shellRef}
      className={cn(
        'group relative overflow-hidden rounded-xl border border-line/80 bg-black shadow-panel',
        className,
      )}
      style={{ aspectRatio: `${timeline.width} / ${timeline.height}` }}
      tabIndex={0}
      aria-label="Video player"
    >
      <canvas
        ref={canvasRef}
        width={timeline.width}
        height={timeline.height}
        className="absolute inset-0 h-full w-full"
      />

      {audioUrl ? (
        <audio ref={audioRef} src={audioUrl} preload="auto" playsInline className="hidden" />
      ) : null}

      <div className="absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-3 pb-2.5 pt-8">
        <input
          type="range"
          min={0}
          max={duration}
          step={0.01}
          value={time}
          onChange={(event) => seek(Number(event.target.value))}
          className="ae-range"
          style={sliderStyle}
          aria-label="Player playhead"
        />
        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRate(rate === 0 ? 1 : 0)}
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
              onClick={() => seek(0)}
              aria-label="Restart"
              className="rounded p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <RotateCcw aria-hidden className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-[10px] text-white/80 sm:text-[11px]">
              {formatTimecode(time, timeline.fps)}{' '}
              <span className="text-white/40">/ {formatTimecode(duration, timeline.fps)}</span>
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
              onClick={() => setMuted((value) => !value)}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="rounded p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              {muted ? <VolumeX aria-hidden className="h-3.5 w-3.5" /> : <Volume2 aria-hidden className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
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
    </div>
  )
}
