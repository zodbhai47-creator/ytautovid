import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Timeline } from '@/types/timeline'
import type { FrameSource } from '@/lib/hm/source'
import { renderFrame } from '@/lib/hm/renderFrame'
import { registerPlayerTransport, type TransportAction } from '@/lib/playerTransport'
import { cn } from '@/lib/utils'
import { PlayerControls } from './PlayerControls'

export interface PlayerSeekRequest {
  time: number
  nonce: number
}

export interface PlayerProps {
  timeline: Timeline
  sources: FrameSource
  /** Optional voice/mix track. Video clips are always previewed muted. */
  audioUrl?: string
  className?: string
  /** A programmatic seek request. Playback updates never feed back into this. */
  seekRequest?: PlayerSeekRequest
  /** Called on every seek and at 30 fps while playing. */
  onTime?: (time: number) => void
  /** Editor-only overlays (handles, guides) rendered above the canvas. */
  overlay?: ReactNode
  /** Let the editor's global shortcuts own Space/J/K/L instead of this Player. */
  externalKeyboard?: boolean
}

function clampRate(value: number): number {
  return Math.max(0.25, Math.min(4, value))
}

export function Player({
  timeline,
  sources,
  audioUrl,
  className,
  seekRequest,
  onTime,
  overlay,
  externalKeyboard = false,
}: PlayerProps) {
  const shellRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const timeRef = useRef(0)
  const rateRef = useRef(0)
  const mutedRef = useRef(false)
  const onTimeRef = useRef(onTime)
  const dirtyRef = useRef(true)
  const controlsRef = useRef({ seek: (_value: number) => undefined as void, setRate: (_value: number) => undefined as void })
  const [time, setTime] = useState(0)
  const [rate, setRateState] = useState(0)
  const [muted, setMuted] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  const duration = Math.max(0.1, timeline.duration)

  useEffect(() => {
    onTimeRef.current = onTime
  }, [onTime])

  const setRate = (value: number) => {
    if (value > 0 && timeRef.current >= duration - 0.02) {
      timeRef.current = 0
      setTime(0)
      onTimeRef.current?.(0)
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
    onTimeRef.current?.(next)
    dirtyRef.current = true
    const audio = audioRef.current
    if (audio) audio.currentTime = next
  }

  useEffect(() => {
    controlsRef.current = { seek, setRate }
  })

  useEffect(() => {
    if (!seekRequest) return
    const next = Math.max(0, Math.min(duration, seekRequest.time))
    timeRef.current = next
    setTime(next)
    onTimeRef.current?.(next)
    dirtyRef.current = true
    if (audioRef.current) audioRef.current.currentTime = next
    // A new request object is the signal; playback updates never mutate it.
  }, [seekRequest, duration])

  // Paint immediately on a seek too: background tabs can throttle rAF, and an
  // explicit seek should always show its exact frame.
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    sources.prepare?.(timeRef.current, false, 0)
    renderFrame(ctx, timeline, timeRef.current, sources)
    dirtyRef.current = false
  }, [seekRequest, sources, timeline])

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
    if (externalKeyboard) return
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
        controlsRef.current.setRate(rateRef.current === 0 ? 1 : 0)
      } else if (event.code === 'KeyL') {
        event.preventDefault()
        controlsRef.current.setRate(1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [externalKeyboard])

  useEffect(() => {
    if (!externalKeyboard) return
    const handle = (action: TransportAction) => {
      if (action === 'toggle') controlsRef.current.setRate(rateRef.current === 0 ? 1 : 0)
      if (action === 'play') controlsRef.current.setRate(1)
      if (action === 'pause') controlsRef.current.setRate(0)
      if (action === 'back') controlsRef.current.setRate(-2)
      if (action === 'forward') controlsRef.current.setRate(1)
    }
    return registerPlayerTransport(handle)
  }, [externalKeyboard])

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
          onTimeRef.current?.(next)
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

      {overlay ? <div className="pointer-events-none absolute inset-0 z-20">{overlay}</div> : null}

      <PlayerControls
        time={time}
        duration={duration}
        fps={timeline.fps}
        rate={rate}
        muted={muted}
        fullscreen={fullscreen}
        onSeek={seek}
        onTogglePlay={() => setRate(rate === 0 ? 1 : 0)}
        onRestart={() => seek(0)}
        onToggleMute={() => setMuted((value) => !value)}
        onToggleFullscreen={() => void toggleFullscreen()}
      />
    </div>
  )
}
