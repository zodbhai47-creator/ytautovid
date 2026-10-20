import { useEffect, useMemo, useRef } from 'react'
import type { Project, Timeline } from '@/types/timeline'
import { PreviewSource } from '@/lib/hm/previewSource'
import { renderFrame } from '@/lib/hm/renderFrame'

interface StylePreviewProps {
  project: Project
  timeline: Timeline
  urls: Record<string, string>
  time: number
}

/** A self-contained canvas preview so the drawer can show draft styles live. */
export function StylePreview({ project, timeline, urls, time }: StylePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sources = useMemo(
    () => new PreviewSource(project.assets, timeline, urls),
    // The source is rebuilt only when media changes; timeline timing is synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [project.assets, urls],
  )

  useEffect(() => {
    sources.syncTimeline(timeline)
  }, [sources, timeline])

  useEffect(() => {
    return () => sources.destroy?.()
  }, [sources])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return
    let alive = true
    let frame = 0
    const draw = () => {
      if (!alive) return
      sources.prepare?.(time, false, 1)
      renderFrame(context, timeline, time, sources)
      frame = window.requestAnimationFrame(draw)
    }
    draw()
    return () => {
      alive = false
      window.cancelAnimationFrame(frame)
    }
  }, [sources, timeline, time])

  return (
    <canvas
      ref={canvasRef}
      width={timeline.width}
      height={timeline.height}
      className="block w-full rounded-lg border border-line/80 bg-black shadow-panel"
      style={{ aspectRatio: `${timeline.width} / ${timeline.height}` }}
      aria-label="Live style preview"
    />
  )
}
