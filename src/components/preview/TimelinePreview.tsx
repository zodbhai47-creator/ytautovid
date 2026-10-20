import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Maximize2, Minimize2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import type { Project, Timeline } from '@/types/timeline'
import { useAssetUrls } from '@/hooks/useAssetUrls'
import { PreviewStage } from '@/components/preview/PreviewStage'
import { cn, formatTimecode } from '@/lib/utils'

export interface TimelinePreviewProps {
  project: Project
  timeline: Timeline
  className?: string
}

export function TimelinePreview({ project, timeline, className }: TimelinePreviewProps) {
  const { urls } = useAssetUrls(project)
  const audioRef = useRef<HTMLAudioElement>(null)
  const shellRef = useRef<HTMLDivElement>(null)
  const lastTick = useRef(0)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  const duration = Math.max(0.1, timeline.duration)
  const voiceUrl = urls[timeline.audio.voice.assetId]
  const fill = `${Math.min(100, (time / duration) * 100).toFixed(2)}%`
  const sliderStyle = useMemo(() => ({ '--ae-fill': fill }) as CSSProperties, [fill])

  useEffect(() => {
    if (!playing) return
    lastTick.current = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now()
      const delta = (now - lastTick.current) / 1000
      lastTick.current = now
      setTime((current) => {
        const next = current + delta
        if (next >= duration) {
          setPlaying(false)
          return duration
        }
        return next
      })
    }, 90)
    return () => window.clearInterval(timer)
  }, [duration, playing])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.muted = muted
  }, [muted])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (playing) void audio.play().catch(() => undefined)
    else audio.pause()
  }, [playing, voiceUrl])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (Math.abs(audio.currentTime - time) > 0.35) audio.currentTime = Math.min(time, duration)
  }, [duration, time, voiceUrl])

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const toggle = () => {
    if (playing) {
      setPlaying(false)
      return
    }
    if (time >= duration - 0.05) seek(0)
    setPlaying(true)
  }

  const seek = (value: number) => {
    const next = Math.max(0, Math.min(duration, value))
    setTime(next)
    const audio = audioRef.current
    if (audio) audio.currentTime = next
  }

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await shellRef.current?.requestFullscreen()
    } catch {
      // Fullscreen can be blocked by an embedding frame; the player still works.
    }
  }

  return (
    <div
      ref={shellRef}
      className={cn('group relative overflow-hidden rounded-xl border border-line/80 bg-black shadow-panel', className)}
      style={{ aspectRatio: `${timeline.width} / ${timeline.height}` }}
    >
      <div className="absolute inset-0">
        <PreviewStage project={project} timeline={timeline} urls={urls} time={time} playing={playing} />
      </div>

      <audio ref={audioRef} src={voiceUrl} preload="auto" className="hidden" />

      <div className="absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 pb-2.5 pt-8">
        <input
          type="range"
          min={0}
          max={duration}
          step={0.01}
          value={time}
          onChange={(event) => seek(Number(event.target.value))}
          className="ae-range"
          style={sliderStyle}
          aria-label="Preview playhead"
        />
        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? 'Pause preview' : 'Play preview'}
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
              aria-label="Restart preview"
              className="rounded p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <RotateCcw aria-hidden className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-[10px] text-white/80 sm:text-[11px]">
              {formatTimecode(time)} <span className="text-white/40">/ {formatTimecode(duration)}</span>
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMuted((value) => !value)}
              aria-label={muted ? 'Unmute preview' : 'Mute preview'}
              className="rounded p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              {muted ? <VolumeX aria-hidden className="h-3.5 w-3.5" /> : <Volume2 aria-hidden className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen preview'}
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
