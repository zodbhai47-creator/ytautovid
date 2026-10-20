import type { VideoItem } from '@/types/timeline'
import { clamp01, ease } from '@/lib/hm/ease'

export interface ItemMotion {
  scale: number
  /** Translation in percent of the frame. */
  x: number
  y: number
  rotation: number
}

/**
 * Camera motion is a pure function of timeline time. Shake uses sine/cosine
 * instead of randomness so preview and export always match frame for frame.
 */
export function motionAt(item: VideoItem, time: number): ItemMotion {
  const progress = clamp01((time - item.start) / Math.max(0.01, item.end - item.start))
  let scale = item.transform.scale
  let x = 0
  let y = 0
  let rotation = item.transform.rotation

  for (const motion of item.motion) {
    if (motion.kind === 'zoom') {
      scale *= motion.from + (motion.to - motion.from) * ease(progress, motion.ease)
    }
    if (motion.kind === 'punchIn' && time >= item.start + motion.at) {
      const local = clamp01((time - item.start - motion.at) / Math.max(0.01, motion.dur))
      scale *= 1 + (motion.scale - 1) * ease(local, 'easeOutCubic')
    }
    if (motion.kind === 'pan') {
      const amount = ease(progress, motion.ease)
      x += (motion.from.x - motion.to.x) * (1 - amount) * 100
      y += (motion.from.y - motion.to.y) * (1 - amount) * 100
    }
    if (motion.kind === 'shake') {
      const local = clamp01((time - item.start - motion.at) / Math.max(0.01, motion.dur))
      const envelope = 1 - local
      x += Math.sin(time * 61) * motion.amp * 100 * envelope
      y += Math.cos(time * 47) * motion.amp * 100 * envelope
    }
    if (motion.kind === 'dutch') {
      rotation += motion.angle
    }
  }

  if (item.kenBurns) {
    const from = item.kenBurns.from
    const to = item.kenBurns.to
    const amount = ease(progress, 'easeInOutCubic')
    const w = from.w + (to.w - from.w) * amount
    const h = from.h + (to.h - from.h) * amount
    const cx = from.x + (to.x - from.x) * amount
    const cy = from.y + (to.y - from.y) * amount
    scale *= 1 / Math.max(0.24, Math.min(w, h))
    x += (0.5 - (cx + w / 2)) * 100
    y += (0.5 - (cy + h / 2)) * 100
  }

  return { scale, x, y, rotation }
}

export function sourceTimeAt(item: VideoItem, time: number): number {
  return Math.max(0, item.srcIn + (time - item.start) * (item.speed || 1))
}
