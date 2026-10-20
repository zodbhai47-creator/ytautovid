import type { Transition, VideoItem } from '@/types/timeline'
import { clamp01, ease, TRANSITION_SECONDS } from '@/lib/hm/ease'

export interface TransitionState {
  alpha: number
  offsetX: number
  offsetY: number
  scale: number
  blur: number
  /** Normalized reveal width from the left, or null for no wipe. */
  wipe: number | null
  overlay?: { color: string; alpha: number }
}

const NEUTRAL: TransitionState = {
  alpha: 1,
  offsetX: 0,
  offsetY: 0,
  scale: 1,
  blur: 0,
  wipe: null,
}

function durationOf(transition: Transition): number {
  if (transition.kind === 'cut') return 0
  return Math.max(0.08, transition.dur || TRANSITION_SECONDS)
}

function stateFor(
  transition: Transition,
  progress: number,
  width: number,
  height: number,
  leaving: boolean,
): TransitionState {
  const p = ease(progress, 'easeOutCubic')
  const direction = leaving ? -1 : 1 // leaving clips slide away, entering clips arrive
  if (transition.kind === 'cut') return NEUTRAL
  if (transition.kind === 'fade') return { ...NEUTRAL, alpha: p }
  if (transition.kind === 'dip-black' || transition.kind === 'dip-white') {
    return {
      ...NEUTRAL,
      overlay: {
        color: transition.kind === 'dip-black' ? '#000000' : '#ffffff',
        alpha: 1 - p,
      },
    }
  }
  if (transition.kind === 'slide-left') {
    return { ...NEUTRAL, offsetX: direction * width * (1 - p) }
  }
  if (transition.kind === 'slide-up') {
    return { ...NEUTRAL, offsetY: direction * height * (1 - p) }
  }
  if (transition.kind === 'whip') {
    return {
      ...NEUTRAL,
      offsetX: direction * width * 1.15 * (1 - p),
      blur: (1 - p) * 22,
      alpha: Math.max(0.15, p),
    }
  }
  if (transition.kind === 'zoom-through') {
    return {
      ...NEUTRAL,
      scale: 1.3 - 0.3 * p,
      alpha: Math.min(1, p * 1.35),
      blur: (1 - p) * 5,
    }
  }
  if (transition.kind === 'wipe') {
    return { ...NEUTRAL, wipe: p }
  }
  if (transition.kind === 'blur') {
    return { ...NEUTRAL, alpha: p, blur: (1 - p) * 24 }
  }
  return NEUTRAL
}

function combine(a: TransitionState, b: TransitionState): TransitionState {
  return {
    alpha: Math.min(a.alpha, b.alpha),
    offsetX: a.offsetX + b.offsetX,
    offsetY: a.offsetY + b.offsetY,
    scale: a.scale * b.scale,
    blur: Math.max(a.blur, b.blur),
    wipe: a.wipe === null ? b.wipe : b.wipe === null ? a.wipe : Math.min(a.wipe, b.wipe),
    overlay: a.overlay && b.overlay
      ? a.overlay.alpha >= b.overlay.alpha
        ? a.overlay
        : b.overlay
      : a.overlay ?? b.overlay,
  }
}

/** Pure transition state from the clip's own in/out handles and timeline time. */
export function transitionAt(
  item: VideoItem,
  time: number,
  width: number,
  height: number,
): TransitionState {
  let state = NEUTRAL

  if (item.transitionIn && item.transitionIn.kind !== 'cut') {
    const dur = durationOf(item.transitionIn)
    const age = time - item.start
    if (age < dur) {
      state = combine(
        state,
        stateFor(item.transitionIn, clamp01(age / dur), width, height, false),
      )
    }
  }

  if (item.transitionOut && item.transitionOut.kind !== 'cut') {
    const dur = durationOf(item.transitionOut)
    const remaining = item.end - time
    if (remaining < dur) {
      state = combine(
        state,
        stateFor(item.transitionOut, clamp01(remaining / dur), width, height, true),
      )
    }
  }

  return state
}
