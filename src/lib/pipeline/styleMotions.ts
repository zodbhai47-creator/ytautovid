import type { Motion, Transition, VideoItem } from '@/types/timeline'
import type { StyleConfig } from '@/lib/styleConfig'
import { TRANSITION_SECONDS } from '@/lib/hm/ease'

/** Deterministic camera recipe so every generated clip follows the saved style. */
export function styleMotion(
  style: StyleConfig,
  index: number,
  image = false,
): { motion: Motion[]; kenBurns?: VideoItem['kenBurns'] } {
  if (image) {
    return {
      motion: style.motion.zoomDrift
        ? [{ kind: 'zoom', from: 1.01, to: 1.055, ease: 'linear' }]
        : [],
      kenBurns: {
        from: { x: 0, y: 0, w: 1, h: 1 },
        to: style.motion.punchIns
          ? { x: 0.05, y: 0.045, w: 0.88, h: 0.9 }
          : { x: 0.025, y: 0.02, w: 0.95, h: 0.95 },
      },
    }
  }

  const motion: Motion[] = []
  const every = Math.max(1, style.motion.punchInEvery)
  if (style.motion.punchIns && index % every === 0) {
    motion.push({ kind: 'punchIn', at: 0.18, scale: 1.16, dur: 0.8 })
  } else if (style.motion.zoomDrift) {
    motion.push({ kind: 'zoom', from: 1.01, to: 1.065, ease: 'linear' })
  }
  if (style.motion.shake && index % 6 === 3) {
    motion.push({ kind: 'shake', at: 0.1, dur: 0.7, amp: 0.007 })
  }
  return { motion }
}

/** First clip is always a hard cut; later clips cycle the style's transitions. */
export function styleTransition(style: StyleConfig, index: number): Transition {
  if (index <= 0 || style.transitions.length === 0) return { kind: 'cut', dur: 0 }
  const kind = style.transitions[index % style.transitions.length] ?? 'cut'
  return { kind, dur: kind === 'cut' ? 0 : TRANSITION_SECONDS }
}
