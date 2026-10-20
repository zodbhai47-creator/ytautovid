import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Magnet, Maximize2, MousePointer2, Scissors, ZoomIn, ZoomOut } from 'lucide-react'
import type { Project, Timeline } from '@/types/timeline'
import type { TimelineMedia } from '@/hooks/useTimelineMedia'
import {
  TIMELINE_BASE_PPS,
  TIMELINE_RULER_HEIGHT,
  TRACK_ROWS,
  TRACK_ROW_HEIGHT,
} from '@/lib/editor/trackConfig'
import { useEditorStore } from '@/stores/editorStore'
import { cn } from '@/lib/utils'
import { TrackHeader } from './TrackHeader'
import { TimelineRuler } from './TimelineRuler'
import { TimelineLanes } from './TimelineLanes'
import { useTimelineDrag } from './useTimelineDrag'
import { Playhead, TimeReadout } from './TimelinePlayhead'

interface AdvancedTimelineProps {
  project: Project
  timeline: Timeline
  media: TimelineMedia
  onCaptionClick: (id: string) => void
}

interface Marquee {
  x: number
  y: number
  w: number
  h: number
}

export function AdvancedTimeline({ project, timeline, media, onCaptionClick }: AdvancedTimelineProps) {
  const selected = useEditorStore((state) => state.selected)
  const zoom = useEditorStore((state) => state.zoom)
  const snap = useEditorStore((state) => state.snap)
  const setZoom = useEditorStore((state) => state.setZoom)
  const setSnap = useEditorStore((state) => state.setSnap)
  const scrollRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [marquee, setMarquee] = useState<Marquee | null>(null)
  const [rulerSnap, setRulerSnap] = useState<number | null>(null)
  const pps = TIMELINE_BASE_PPS * zoom
  const contentWidth = Math.max(900, timeline.duration * pps + 30)
  const tracksHeight = TRACK_ROWS.length * TRACK_ROW_HEIGHT
  const { startClipGesture, snapAt } = useTimelineDrag({ project, timeline, pps, selected })
  const guideSnap = snapAt ?? rulerSnap

  useEffect(() => {
    const node = scrollRef.current
    if (!node) return
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      const rect = node.getBoundingClientRect()
      const anchor = event.clientX - rect.left
      const time = (node.scrollLeft + anchor) / pps
      const next = Math.max(0.4, Math.min(8, zoom * Math.exp(-event.deltaY * 0.0018)))
      setZoom(next)
      window.requestAnimationFrame(() => {
        node.scrollLeft = time * TIMELINE_BASE_PPS * next - anchor
      })
    }
    node.addEventListener('wheel', onWheel, { passive: false })
    return () => node.removeEventListener('wheel', onWheel)
  }, [pps, zoom, setZoom])

  const fit = () => {
    const node = scrollRef.current
    if (!node) return
    setZoom(Math.max(0.4, Math.min(8, (node.clientWidth - 36) / Math.max(1, timeline.duration * TIMELINE_BASE_PPS))))
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    const target = event.target as HTMLElement
    const clip = target.closest<HTMLElement>('[data-clip-id]')
    if (clip?.dataset.clipId) {
      const handle = target.closest<HTMLElement>('[data-handle]')?.dataset.handle
      startClipGesture(event, clip.dataset.clipId, handle === 'left' || handle === 'right' ? handle : null)
      return
    }
    if (target.closest('[data-caption-id]')) return

    const node = contentRef.current
    if (!node) return
    event.preventDefault()
    const store = useEditorStore.getState()
    const rect = node.getBoundingClientRect()
    const time = Math.max(0, Math.min(timeline.duration, (event.clientX - rect.left) / pps))
    if (!event.shiftKey) store.clearSelection()
    store.requestSeek(time)

    const base = event.shiftKey ? [...store.selected] : []
    const startX = event.clientX - rect.left
    const startY = event.clientY - rect.top
    let moved = false

    const onMove = (pointer: PointerEvent) => {
      const x = pointer.clientX - rect.left
      const y = pointer.clientY - rect.top
      if (!moved && Math.hypot(x - startX, y - startY) < 3) return
      moved = true
      const next = {
        x: Math.min(startX, x),
        y: Math.max(0, Math.min(startY, y)),
        w: Math.abs(x - startX),
        h: Math.abs(y - startY),
      }
      setMarquee(next)
      const global = {
        left: rect.left + next.x,
        top: rect.top + next.y,
        right: rect.left + next.x + next.w,
        bottom: rect.top + next.y + next.h,
      }
      const ids: string[] = []
      node.querySelectorAll<HTMLElement>('[data-clip-id]').forEach((element) => {
        const box = element.getBoundingClientRect()
        if (box.right > global.left && box.left < global.right && box.bottom > global.top && box.top < global.bottom) {
          const id = element.dataset.clipId
          if (id) ids.push(id)
        }
      })
      useEditorStore.getState().select(event.shiftKey ? [...base, ...ids] : ids)
    }

    const onUp = () => {
      setMarquee(null)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return (
    <section className="flex h-[354px] shrink-0 flex-col border-t border-line/70 bg-panel/55">
      <div className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-line/60 px-3">
        <div className="flex min-w-0 items-center gap-2">
          <Scissors className="h-3.5 w-3.5 text-accent-soft" aria-hidden />
          <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-content">Timeline</span>
          <span className="rounded border border-line bg-panel-alt px-1.5 py-0.5 font-mono text-[9px] text-content-faint">
            {timeline.fps} fps
          </span>
          <TimeReadout fps={timeline.fps} />
          {selected.length > 0 ? (
            <span className="flex items-center gap-1 rounded border border-accent/35 bg-accent/10 px-1.5 py-0.5 text-[9px] font-bold text-accent-soft">
              <MousePointer2 className="h-2.5 w-2.5" aria-hidden />
              {selected.length} selected
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSnap(!snap)}
            title="Toggle snapping (N)"
            aria-pressed={snap}
            className={cn(
              'flex h-7 items-center gap-1 rounded-md border px-2 text-[9px] font-bold transition',
              snap
                ? 'border-accent/40 bg-accent/15 text-accent-soft'
                : 'border-line bg-panel-alt text-content-muted hover:text-white',
            )}
          >
            <Magnet className="h-3 w-3" aria-hidden />
            Snap {snap ? 'on' : 'off'}
          </button>
          <span className="mx-1 h-4 w-px bg-line" />
          <button
            type="button"
            onClick={() => setZoom(zoom / 1.25)}
            aria-label="Zoom out timeline"
            className="rounded p-1.5 text-content-faint transition hover:bg-white/5 hover:text-white"
          >
            <ZoomOut className="h-3.5 w-3.5" aria-hidden />
          </button>
          <span className="w-9 text-center font-mono text-[9px] text-content-faint">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom(zoom * 1.25)}
            aria-label="Zoom in timeline"
            className="rounded p-1.5 text-content-faint transition hover:bg-white/5 hover:text-white"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={fit}
            aria-label="Fit timeline"
            title="Fit timeline"
            className="rounded p-1.5 text-content-faint transition hover:bg-white/5 hover:text-white"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="w-[138px] shrink-0 border-r border-line/60 bg-panel/80">
          <div className="flex h-[28px] items-end border-b border-line/60 px-2 pb-1 text-[8px] font-bold uppercase tracking-[0.16em] text-content-faint">
            Tracks
          </div>
          {TRACK_ROWS.map((row) => (
            <TrackHeader key={row.key} row={row} state={timeline.trackState?.[row.key]} />
          ))}
        </div>

        <div ref={scrollRef} className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden">
          <div
            ref={contentRef}
            className="relative select-none"
            style={{ width: contentWidth, height: TIMELINE_RULER_HEIGHT + tracksHeight, touchAction: 'none' }}
            onPointerDown={onPointerDown}
          >
            <TimelineRuler timeline={timeline} pps={pps} width={contentWidth} onSnap={setRulerSnap} />

            <div>
              {TRACK_ROWS.map((row) => (
                <TimelineLanes
                  key={row.key}
                  project={project}
                  timeline={timeline}
                  media={media}
                  row={row}
                  pps={pps}
                  selected={selected}
                  onCaptionClick={onCaptionClick}
                />
              ))}
            </div>

            {guideSnap !== null ? (
              <div
                className="pointer-events-none absolute top-0 z-20 h-full w-px bg-emerald-300/80"
                style={{ left: guideSnap * pps }}
                aria-hidden
              />
            ) : null}
            <Playhead pps={pps} timeline={timeline} />
            {marquee ? (
              <div
                className="pointer-events-none absolute z-30 rounded-sm border border-accent/70 bg-accent/10"
                style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h }}
                aria-hidden
              />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
