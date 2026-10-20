import type { Ease } from '@/types/timeline'

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

export function ease(value: number, kind: Ease = 'easeOutCubic'): number {
  const t = clamp01(value)
  if (kind === 'linear') return t
  if (kind === 'easeInOutCubic') {
    return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
  }
  if (kind === 'easeOutExpo') return t === 1 ? 1 : 1 - 2 ** (-10 * t)
  return 1 - (1 - t) ** 3
}

/** 8-14 frames at 30 fps is roughly 0.26-0.47 s; use the same default everywhere. */
export const TRANSITION_SECONDS = 0.37
