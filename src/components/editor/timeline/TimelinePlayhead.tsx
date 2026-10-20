import type { PointerEvent as ReactPointerEvent } from 'react'
import type { Timeline } from '@/types/timeline'
import { useEditorStore } from '@/stores/editorStore'
import { formatTimecode } from '@/lib/utils'

export function TimeReadout({ fps }: { fps: number }) {
  const playhead = useEditorStore((state) => state.playhead)
  return <span className="font-mono text-[9px] text-content-faint">{formatTimecode(playhead, fps)}</span>
}

export function Playhead({ pps, timeline }: { pps: number; timeline: Timeline }) {
  const playhead = useEditorStore((state) => state.playhead)

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const lane = event.currentTarget.parentElement?.parentElement
    if (!lane) return
    const rect = lane.getBoundingClientRect()
    const seek = (clientX: number) => {
      const time = Math.max(0, Math.min(timeline.duration, (clientX - rect.left) / pps))
      useEditorStore.getState().requestSeek(time)
    }
    seek(event.clientX)
    const onMove = (pointer: PointerEvent) => seek(pointer.clientX)
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return (
    <div
      className="pointer-events-none absolute top-0 z-30 h-full"
      style={{ left: playhead * pps }}
    >
      <button
        type="button"
        aria-label="Drag playhead"
        title="Drag playhead"
        onPointerDown={onPointerDown}
        className="pointer-events-auto absolute -left-2 top-0 flex h-4 w-4 cursor-ew-resize items-start justify-center"
      >
        <span className="mt-0.5 block h-2.5 w-2.5 rounded-b-sm bg-accent shadow-[0_0_10px_rgba(168,85,247,0.7)]" />
      </button>
      <div className="absolute top-2 h-[calc(100%-8px)] w-px bg-accent/90" />
    </div>
  )
}
