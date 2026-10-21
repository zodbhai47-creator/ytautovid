import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import type { Timeline } from '@/types/timeline'
import type { EditStyle } from '@/types/style'
import { renderFrame } from '@/lib/hm/renderFrame'
import { SampleFrameSource } from '@/lib/styles/sampleSource'
import { SAMPLE_DURATION } from '@/lib/styles/styleSample'
import { cn } from '@/lib/utils'

interface StyleStudioPreviewProps {
  style: EditStyle
  timeline: Timeline
  compact?: boolean
}

export function StyleStudioPreview({ style, timeline, compact = false }: StyleStudioPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const timeRef = useRef(0)
  const playingRef = useRef(true)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(true)
  const sources = useMemo(
    () => new SampleFrameSource(timeline.width, timeline.height, style.accent),
    [timeline.width, timeline.height, style.accent],
  )

  useEffect(() => {
    return () => sources.destroy()
  }, [sources])

  useEffect(() => {
    timeRef.current = 0
    setTime(0)
  }, [timeline])

  useEffect(() => {
    const style = timeline.captions.style
    void document.fonts
      .load(`${style.weight} ${style.size}px "${style.font}", Montserrat`)
      .catch(() => undefined)
  }, [timeline.captions.style])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let frame = 0
    let last = performance.now()
    let lastUi = 0
    renderFrame(ctx, timeline, timeRef.current, sources)
    const tick = (now: number) => {
      const delta = Math.min(0.1, (now - last) / 1000)
      last = now
      if (playingRef.current) {
        timeRef.current = (timeRef.current + delta) % SAMPLE_DURATION
        if (now - lastUi > 90) {
          setTime(timeRef.current)
          lastUi = now
        }
      }
      renderFrame(ctx, timeline, timeRef.current, sources)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [sources, timeline])

  const seek = (value: number) => {
    timeRef.current = Math.max(0, Math.min(SAMPLE_DURATION, value))
    setTime(timeRef.current)
  }

  const togglePlay = () => {
    const next = !playingRef.current
    playingRef.current = next
    setPlaying(next)
  }

  const restart = () => {
    seek(0)
    playingRef.current = true
    setPlaying(true)
  }

  const main = timeline.tracks.find((track) => track.type === 'main')
  const broll = timeline.tracks.find((track) => track.type === 'broll')
  const cuts = main?.items.length ?? 0
  const caption = style.captions
  const fill = `${(time / SAMPLE_DURATION) * 100}%`
  const sliderStyle = { '--ae-fill': fill } as CSSProperties
  const portrait = style.aspect === '9:16'

  return (
    <div className={cn('space-y-3', compact && 'space-y-2')}>
      <div
        className={cn('relative mx-auto', portrait ? (compact ? 'w-full max-w-[220px]' : 'w-full max-w-[310px]') : 'w-full')}
      >
        <canvas
          ref={canvasRef}
          width={timeline.width}
          height={timeline.height}
          className="block w-full rounded-lg border border-line/80 bg-black shadow-panel"
          style={{ aspectRatio: `${timeline.width} / ${timeline.height}` }}
          aria-label={`${style.name} style preview on a 10 second sample timeline`}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-2.5">
          <span className="rounded border border-white/10 bg-black/45 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider text-white/70 backdrop-blur">
            10s sample
          </span>
          <span className="rounded border border-white/10 bg-black/45 px-1.5 py-0.5 font-mono text-[8px] text-white/70 backdrop-blur">
            {style.aspect} · {style.look.grade}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? 'Pause style preview' : 'Play style preview'}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-panel-alt text-content-muted transition hover:border-line-bright hover:text-white"
        >
          {playing ? <Pause className="h-3 w-3" aria-hidden /> : <Play className="h-3 w-3" aria-hidden />}
        </button>
        <button
          type="button"
          onClick={restart}
          aria-label="Restart style preview"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-content-faint transition hover:bg-white/5 hover:text-white"
        >
          <RotateCcw className="h-3 w-3" aria-hidden />
        </button>
        <input
          type="range"
          min={0}
          max={SAMPLE_DURATION}
          step={0.01}
          value={time}
          onChange={(event) => seek(Number(event.target.value))}
          className="ae-range"
          style={sliderStyle}
          aria-label="Style preview playhead"
        />
        <span className="w-[52px] shrink-0 text-right font-mono text-[9px] text-content-faint">
          {time.toFixed(1)} / 10s
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <Metric label={`${cuts} cuts`} />
        <Metric label={`${style.pacing.avgBeat.toFixed(1)}s beats`} />
        <Metric label={`${Math.round(style.brollDensity * 100)}% B-roll`} />
        <Metric label={`${broll?.items.length ?? 0} cutaways`} />
        <Metric label={`${caption.size}px captions`} />
        <Metric label={caption.case === 'upper' ? 'UPPERCASE' : `${caption.maxWords} words/card`} />
        <Metric label={caption.posY < 0.75 ? 'high position' : 'lower third'} />
        <Metric label={style.motion.punchIns ? 'punch-ins' : 'zoom drift'} />
        <Metric label={style.transitions.slice(1, 3).join(' / ') || 'hard cuts'} />
        {style.look.letterbox ? <Metric label="letterbox" /> : null}
      </div>
    </div>
  )
}

function Metric({ label }: { label: string }) {
  return (
    <span className="rounded-md border border-line/70 bg-void/40 px-2 py-1 text-[9px] text-content-muted">
      {label}
    </span>
  )
}
