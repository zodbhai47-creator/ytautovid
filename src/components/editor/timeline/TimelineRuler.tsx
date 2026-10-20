import { useMemo, type PointerEvent as ReactPointerEvent } from 'react'
import type { Timeline } from '@/types/timeline'
import { collectSnapTargets, nearestSnap } from '@/lib/editor/snapping'
import { useEditorStore } from '@/stores/editorStore'
import { formatTime } from '@/lib/utils'

interface TimelineRulerProps {
  timeline: Timeline
  pps: number
  width: number
  onSnap: (value: number | null) => void
}

const STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300]

function tickStep(pps: number): number {
  return STEPS.find((step) => pps * step >= 70) ?? 600
}

export function TimelineRuler({ timeline, pps, width, onSnap }: TimelineRulerProps) {
  const targets = useMemo(
    () => collectSnapTargets(timeline, -1, new Set()),
    [timeline],
  )
  const step = tickStep(pps)
  const ticks = Math.ceil(timeline.duration / step) + 1

  const seekAt = (clientX: number, rect: DOMRect) => {
    const store = useEditorStore.getState()
    const raw = Math.max(0, Math.min(timeline.duration, (clientX - rect.left) / pps))
    let next = raw
    let snap: number | null = null
    if (store.snap) {
      const hit = nearestSnap(raw, targets, 8 / pps)
      if (hit !== null) {
        next = hit
        snap = hit
      }
    }
    store.requestSeek(next)
    onSnap(snap)
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const rect = event.currentTarget.getBoundingClientRect()
    seekAt(event.clientX, rect)
    const onMove = (pointer: PointerEvent) => seekAt(pointer.clientX, rect)
    const onUp = () => {
      onSnap(null)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return (
    <div
      className="relative h-[28px] cursor-ew-resize select-none border-b border-line/60 bg-panel-alt/70"
      style={{
        width,
        backgroundImage: `linear-gradient(to right, rgba(255,255,255,0.055) 1px, transparent 1px)`,
        backgroundSize: `${Math.max(4, pps)}px 100%`,
      }}
      onPointerDown={onPointerDown}
      role="group"
      aria-label="Timeline ruler and playhead"
    >
      {Array.from({ length: ticks }, (_, index) => {
        const time = index * step
        return (
          <span
            key={time}
            className="pointer-events-none absolute bottom-0 top-0 border-l border-white/15"
            style={{ left: time * pps }}
          >
            <span className="absolute left-1 top-1 font-mono text-[8px] text-content-faint">{formatTime(time)}</span>
          </span>
        )
      })}
    </div>
  )
}
