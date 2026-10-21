import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import type { Rect, Timeline, VideoItem } from '@/types/timeline'
import { findItem, isVideoItem, type ItemRef } from '@/lib/editor/timelineOps'
import { useEditorStore } from '@/stores/editorStore'
import { cn } from '@/lib/utils'

interface CanvasOverlayProps {
  timeline: Timeline
  selected: string[]
  safeGuides: boolean
}

type Handle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'
type DragMode = 'move' | Handle

interface DragState {
  mode: DragMode
  startX: number
  startY: number
  rect: DOMRect
  box: Rect
  centerX: number
  centerY: number
}

interface CanvasEntry {
  ref: ItemRef
  box: Rect
  rotation: number
  label: string
  editable: boolean
  z: number
}

const HANDLES: { key: Handle; className: string }[] = [
  { key: 'nw', className: '-left-1 -top-1 cursor-nwse-resize' },
  { key: 'n', className: 'left-1/2 -top-1 -translate-x-1/2 cursor-ns-resize' },
  { key: 'ne', className: '-right-1 -top-1 cursor-nesw-resize' },
  { key: 'e', className: '-right-1 top-1/2 -translate-y-1/2 cursor-ew-resize' },
  { key: 'se', className: '-right-1 -bottom-1 cursor-nwse-resize' },
  { key: 's', className: 'left-1/2 -bottom-1 -translate-x-1/2 cursor-ns-resize' },
  { key: 'sw', className: '-left-1 -bottom-1 cursor-nesw-resize' },
  { key: 'w', className: '-left-1 top-1/2 -translate-y-1/2 cursor-ew-resize' },
]

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function resizeBox(start: Rect, mode: Handle, dx: number, dy: number): Rect {
  const min = 0.04
  let left = start.x
  let top = start.y
  let right = start.x + start.w
  let bottom = start.y + start.h
  if (mode.includes('w')) left = clamp(left + dx, 0, right - min)
  if (mode.includes('e')) right = clamp(right + dx, left + min, 1)
  if (mode.includes('n')) top = clamp(top + dy, 0, bottom - min)
  if (mode.includes('s')) bottom = clamp(bottom + dy, top + min, 1)
  return { x: left, y: top, w: right - left, h: bottom - top }
}

function videoResize(start: Rect, centerX: number, centerY: number, mode: Handle, dx: number, dy: number) {
  const next = resizeBox(start, mode, dx, dy)
  let size = mode === 'e' || mode === 'w' ? next.w : mode === 'n' || mode === 's' ? next.h : (next.w + next.h) / 2
  size = clamp(size, 0.1, 2.5)
  const x = mode.includes('e') ? next.x + size / 2 : mode.includes('w') ? next.x + next.w - size / 2 : centerX
  const y = mode.includes('s') ? next.y + size / 2 : mode.includes('n') ? next.y + next.h - size / 2 : centerY
  return { x: clamp(x, 0, 1), y: clamp(y, 0, 1), scale: size }
}

function videoBox(item: VideoItem): Rect {
  const size = clamp(item.transform.scale, 0.05, 2.5)
  return { x: item.transform.x - size / 2, y: item.transform.y - size / 2, w: size, h: size }
}

function boxFor(ref: ItemRef): Rect {
  if (isVideoItem(ref.item)) return videoBox(ref.item)
  if ('box' in ref.item) return { ...ref.item.box }
  return { x: 0, y: 0, w: 1, h: 1 }
}

function entryFor(ref: ItemRef, z: number): CanvasEntry {
  const item = ref.item
  if (isVideoItem(item)) {
    return {
      ref,
      box: videoBox(item),
      rotation: item.transform.rotation,
      label: ref.track.type === 'main' ? 'Main footage' : 'B-roll',
      editable: true,
      z,
    }
  }
  return {
    ref,
    box: boxFor(ref),
    rotation: 0,
    label: 'projection' in item ? 'Map' : 'template' in item ? item.template.replace(/([A-Z])/g, ' $1') : 'Graphic',
    editable: !('projection' in item),
    z,
  }
}

/**
 * Every active canvas box is clickable, not only the current selection.
 * Graphics sit above footage so a click on an overlay opens that graphic while
 * a click on the exposed frame still selects the main/B-roll shot underneath.
 */
export function CanvasOverlay({ timeline, selected, safeGuides }: CanvasOverlayProps) {
  const playhead = useEditorStore((state) => state.playhead)
  const rootRef = useRef<HTMLDivElement>(null)
  const drag = useRef<DragState | null>(null)
  const selectedId = selected[0]

  const entries: CanvasEntry[] = []
  let z = 0
  for (const track of timeline.tracks) {
    if (
      track.type !== 'main' &&
      track.type !== 'broll' &&
      track.type !== 'maps' &&
      track.type !== 'graphics'
    ) {
      continue
    }
    if (timeline.trackState?.[track.type]?.hidden) continue
    for (const item of track.items) {
      if (playhead < item.start - 0.001 || playhead >= item.end) continue
      const ref = findItem(timeline, item.id)
      if (ref) entries.push(entryFor(ref, z))
      z += 1
    }
  }

  const updateDrag = (state: DragState, target: ItemRef, dx: number, dy: number) => {
    const store = useEditorStore.getState()
    store.updateItem(target.item.id, (draft) => {
      if (isVideoItem(draft)) {
        if (state.mode === 'move') {
          draft.transform.x = clamp(state.box.x + state.box.w / 2 + dx, 0, 1)
          draft.transform.y = clamp(state.box.y + state.box.h / 2 + dy, 0, 1)
        } else {
          const resized = videoResize(state.box, state.centerX, state.centerY, state.mode, dx, dy)
          draft.transform.x = resized.x
          draft.transform.y = resized.y
          draft.transform.scale = resized.scale
        }
      } else if ('box' in draft) {
        if (state.mode === 'move') {
          draft.box = {
            ...state.box,
            x: clamp(state.box.x + dx, 0, 1 - state.box.w),
            y: clamp(state.box.y + dy, 0, 1 - state.box.h),
          }
        } else {
          draft.box = resizeBox(state.box, state.mode, dx, dy)
        }
      }
    }, { history: false })
  }

  const onPointerDown = (entry: CanvasEntry, mode: DragMode) => (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || !rootRef.current) return
    event.preventDefault()
    event.stopPropagation()
    const store = useEditorStore.getState()
    const selectedNow = selected.includes(entry.ref.item.id)
    if (!selectedNow) {
      store.select([entry.ref.item.id], event.shiftKey)
      return
    }
    if (!entry.editable) return

    const rect = rootRef.current.getBoundingClientRect()
    drag.current = {
      mode,
      startX: event.clientX,
      startY: event.clientY,
      rect,
      box: entry.box,
      centerX: entry.box.x + entry.box.w / 2,
      centerY: entry.box.y + entry.box.h / 2,
    }
    store.beginGesture()
    const onMove = (pointer: PointerEvent) => {
      const state = drag.current
      if (!state) return
      const dx = (pointer.clientX - state.startX) / Math.max(1, state.rect.width)
      const dy = (pointer.clientY - state.startY) / Math.max(1, state.rect.height)
      updateDrag(state, entry.ref, dx, dy)
    }
    const onUp = () => {
      drag.current = null
      useEditorStore.getState().endGesture()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return (
    <div ref={rootRef} data-canvas-overlay className="pointer-events-none absolute inset-0">
      {safeGuides ? <SafeGuides /> : null}
      {entries.map((entry) => {
        const active = entry.ref.item.id === selectedId
        return (
          <div
            key={entry.ref.item.id}
            data-canvas-item={entry.ref.item.id}
            role="button"
            tabIndex={0}
            aria-label={`Select ${entry.label}`}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                useEditorStore.getState().select([entry.ref.item.id], event.shiftKey)
              }
            }}
            onPointerDown={onPointerDown(entry, 'move')}
            className={cn(
              'group pointer-events-auto absolute border transition-colors',
              active
                ? 'border-accent/90 bg-accent/[0.06] shadow-[0_0_0_1px_rgba(0,0,0,0.55)]'
                : 'border-transparent bg-transparent hover:border-accent/60 hover:bg-accent/[0.035]',
            )}
            style={{
              left: `${entry.box.x * 100}%`,
              top: `${entry.box.y * 100}%`,
              width: `${entry.box.w * 100}%`,
              height: `${entry.box.h * 100}%`,
              transform: entry.rotation ? `rotate(${entry.rotation}deg)` : undefined,
              cursor: entry.editable ? 'move' : 'pointer',
              zIndex: entry.z + 1,
            }}
          >
            <span
              className={cn(
                'pointer-events-none absolute -top-5 left-0 max-w-[180px] truncate rounded px-1.5 py-0.5 text-[9px] font-bold text-white',
                active ? 'bg-accent/90' : 'bg-black/65 opacity-0 group-hover:opacity-100',
              )}
            >
              {entry.label}
            </span>
            {active && entry.editable
              ? HANDLES.map((handle) => (
                  <button
                    key={handle.key}
                    type="button"
                    aria-label={`Resize ${handle.key}`}
                    onPointerDown={onPointerDown(entry, handle.key)}
                    className={cn(
                      'absolute h-2.5 w-2.5 rounded-sm border border-white bg-accent shadow',
                      handle.className,
                    )}
                  />
                ))
              : null}
          </div>
        )
      })}
    </div>
  )
}

function SafeGuides() {
  return (
    <>
      <div className="pointer-events-none absolute inset-[5%] border border-dashed border-white/20">
        <span className="absolute -top-4 left-0 text-[8px] font-bold uppercase tracking-wider text-white/30">Action safe</span>
      </div>
      <div className="pointer-events-none absolute inset-[10%] border border-dashed border-accent/30">
        <span className="absolute -top-4 left-0 text-[8px] font-bold uppercase tracking-wider text-accent/40">Title safe</span>
      </div>
    </>
  )
}
