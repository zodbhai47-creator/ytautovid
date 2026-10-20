import { useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { Project, Timeline } from '@/types/timeline'
import {
  compatibleTracks,
  findItem,
  isTrackLocked,
  isVideoItem,
  sourceEndLimit,
  sourceStartLimit,
  type ItemEdit,
  type ItemRef,
  type VisualTrackType,
} from '@/lib/editor/timelineOps'
import { collectSnapTargets, nearestSnap, snapRange } from '@/lib/editor/snapping'
import { useEditorStore } from '@/stores/editorStore'

interface TimelineDragArgs {
  project: Project
  timeline: Timeline
  pps: number
  selected: string[]
}

interface Origin {
  id: string
  trackType: VisualTrackType
  start: number
  end: number
  srcIn: number
  speed: number
  video: boolean
  assetDuration?: number
  assetKind?: string
}

function originFrom(ref: ItemRef, project: Project): Origin {
  const item = ref.item
  if (!isVideoItem(item)) {
    return { id: item.id, trackType: ref.track.type, start: item.start, end: item.end, srcIn: 0, speed: 1, video: false }
  }
  const asset = project.assets.find((entry) => entry.id === item.assetId)
  return {
    id: item.id,
    trackType: ref.track.type,
    start: item.start,
    end: item.end,
    srcIn: item.srcIn,
    speed: Math.max(0.25, item.speed || 1),
    video: true,
    assetDuration: asset?.duration,
    assetKind: asset?.kind,
  }
}

function usesSource(origin: Origin): boolean {
  return origin.video && origin.assetKind === 'video'
}

function trackAt(clientX: number, clientY: number): VisualTrackType | null {
  const element = document.elementFromPoint(clientX, clientY)
  const lane = element?.closest<HTMLElement>('[data-track-id]')
  const value = lane?.dataset.trackId
  return value === 'main' || value === 'broll' || value === 'graphics' || value === 'maps' ? value : null
}

/** Pointer gestures for moving a selection and trimming one clip. */
export function useTimelineDrag({ project, timeline, pps, selected }: TimelineDragArgs) {
  const [snapAt, setSnapAt] = useState<number | null>(null)

  const startClipGesture = (
    event: ReactPointerEvent<HTMLElement>,
    id: string,
    handle: 'left' | 'right' | null,
  ) => {
    if (event.button !== 0) return
    const store = useEditorStore.getState()
    const current = store.project?.timeline ?? timeline
    const clicked = findItem(current, id)
    if (!clicked) return
    event.preventDefault()
    event.stopPropagation()

    const additive = event.shiftKey
    const clickedSelected = selected.includes(id)
    const nextSelection = clickedSelected
      ? selected
      : additive
        ? [...selected, id]
        : [id]
    store.select(nextSelection)

    if (isTrackLocked(current, clicked.track.type)) return

    const playhead = store.playhead
    if (playhead < clicked.item.start || playhead >= clicked.item.end) {
      store.requestSeek(clicked.item.start + 0.001)
    }

    const gestureRefs = handle
      ? [clicked]
      : nextSelection
          .map((entry) => findItem(current, entry))
          .filter((ref): ref is ItemRef => Boolean(ref) && !isTrackLocked(current, ref!.track.type))
    const origins = gestureRefs.map((ref) => originFrom(ref, project))
    if (origins.length === 0) return
    const activeIds = new Set(origins.map((origin) => origin.id))
    const targets = collectSnapTargets(current, playhead, activeIds)
    const startX = event.clientX
    const groupStart = Math.min(...origins.map((origin) => origin.start))
    const groupEnd = Math.max(...origins.map((origin) => origin.end))
    const single = origins.length === 1
    store.beginGesture()

    const onMove = (pointer: PointerEvent) => {
      let delta = (pointer.clientX - startX) / pps
      if (!handle) delta = Math.max(delta, -groupStart)
      const snapEnabled = useEditorStore.getState().snap
      let snapped: number | null = null

      if (!handle) {
        if (single) {
          const target = trackAt(pointer.clientX, pointer.clientY)
          if (target && target !== origins[0]!.trackType && compatibleTracks(origins[0]!.trackType, target)) {
            origins[0]!.trackType = target
          }
        }
        if (snapEnabled) {
          const hit = snapRange(groupStart + delta, groupEnd + delta, targets, 8 / pps)
          if (hit) {
            delta += hit.delta
            if (groupStart + delta < 0) delta = -groupStart
            snapped = hit.target
          }
        }
        setSnapAt(snapped)
        const edits: ItemEdit[] = origins.map((origin) => ({
          id: origin.id,
          start: origin.start + delta,
          end: origin.end + delta,
          trackType: single ? origin.trackType : undefined,
        }))
        useEditorStore.getState().applyEdits(edits)
        return
      }

      const origin = origins[0]!
      if (handle === 'left') {
        const minimum = usesSource(origin) ? sourceStartLimit({
          id: origin.id,
          start: origin.start,
          end: origin.end,
          assetId: '',
          srcIn: origin.srcIn,
          speed: origin.speed,
          volume: 0,
          transform: { x: 0.5, y: 0.5, scale: 1, rotation: 0 },
          motion: [],
        }) : 0
        let start = Math.max(minimum, Math.min(origin.start + delta, origin.end - 0.12))
        if (snapEnabled) {
          const hit = nearestSnap(start, targets, 8 / pps)
          if (hit !== null) {
            start = Math.max(minimum, Math.min(hit, origin.end - 0.12))
            snapped = hit
          }
        }
        const srcIn = usesSource(origin) ? Math.max(0, origin.srcIn + (start - origin.start) * origin.speed) : origin.srcIn
        setSnapAt(snapped)
        useEditorStore.getState().applyEdits([{ id: origin.id, start, end: origin.end, srcIn }])
      } else {
        const maximum = usesSource(origin)
          ? sourceEndLimit(
              {
                id: origin.id,
                start: origin.start,
                end: origin.end,
                assetId: '',
                srcIn: origin.srcIn,
                speed: origin.speed,
                volume: 0,
                transform: { x: 0.5, y: 0.5, scale: 1, rotation: 0 },
                motion: [],
              },
              origin.assetDuration,
            )
          : Number.POSITIVE_INFINITY
        let end = Math.min(origin.end + delta, maximum)
        end = Math.max(origin.start + 0.12, end)
        if (snapEnabled) {
          const hit = nearestSnap(end, targets, 8 / pps)
          if (hit !== null && hit >= origin.start + 0.12 && hit <= maximum) {
            end = hit
            snapped = hit
          }
        }
        setSnapAt(snapped)
        useEditorStore.getState().applyEdits([{ id: origin.id, start: origin.start, end }])
      }
    }

    const onUp = () => {
      useEditorStore.getState().endGesture()
      setSnapAt(null)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return { startClipGesture, snapAt }
}
