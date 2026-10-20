import type { CaptionTrack, Look, Timeline, VideoItem } from '@/types/timeline'

export function activeVideo(timeline: Timeline, type: 'main' | 'broll', time: number): VideoItem | null {
  const track = timeline.tracks.find((item) => item.type === type)
  if (!track || (track.type !== 'main' && track.type !== 'broll')) return null
  return track.items.find((item) => time >= item.start && time < item.end) ?? null
}

export function activeCaption(timeline: Timeline, time: number): CaptionTrack['groups'][number] | null {
  if (!timeline.captions.enabled) return null
  return timeline.captions.groups.find((group) => time >= group.start && time < group.end) ?? null
}

export function captionText(timeline: Timeline, group: CaptionTrack['groups'][number]): string {
  const [start, end] = group.wordIdx
  return timeline.words
    .slice(start, end + 1)
    .map((word) => word.text)
    .join(' ')
}

export function captionFontSize(size: number, width: number): string {
  const cqw = Math.max(1.2, (size / Math.max(1, width)) * 100 * 1.35)
  return `clamp(11px, ${cqw.toFixed(2)}cqw, 62px)`
}

function ease(value: number, kind: string): number {
  const clamped = Math.max(0, Math.min(1, value))
  if (kind === 'easeOutCubic') return 1 - (1 - clamped) ** 3
  if (kind === 'easeInOutCubic') {
    return clamped < 0.5 ? 4 * clamped ** 3 : 1 - (-2 * clamped + 2) ** 3 / 2
  }
  if (kind === 'easeOutExpo') return clamped === 1 ? 1 : 1 - 2 ** (-10 * clamped)
  return clamped
}

export function itemTransform(item: VideoItem, time: number, image: boolean): string {
  const progress = Math.max(0, Math.min(1, (time - item.start) / Math.max(0.01, item.end - item.start)))
  let scale = item.transform.scale
  let translateX = 0
  let translateY = 0

  for (const motion of item.motion) {
    if (motion.kind === 'zoom') {
      scale *= motion.from + (motion.to - motion.from) * ease(progress, motion.ease)
    }
    if (motion.kind === 'punchIn' && time >= item.start + motion.at) {
      const local = Math.min(1, (time - item.start - motion.at) / Math.max(0.01, motion.dur))
      scale *= 1 + (motion.scale - 1) * ease(local, 'easeOutCubic')
    }
    if (motion.kind === 'pan') {
      const amount = ease(progress, motion.ease)
      translateX += (motion.from.x - motion.to.x) * (1 - amount) * 100
      translateY += (motion.from.y - motion.to.y) * (1 - amount) * 100
    }
  }

  if (image && item.kenBurns) {
    const from = item.kenBurns.from
    const to = item.kenBurns.to
    const amount = ease(progress, 'easeInOutCubic')
    const w = from.w + (to.w - from.w) * amount
    const h = from.h + (to.h - from.h) * amount
    const x = from.x + (to.x - from.x) * amount
    const y = from.y + (to.y - from.y) * amount
    scale *= 1 / Math.max(0.24, Math.min(w, h))
    translateX += (0.5 - (x + w / 2)) * 100
    translateY += (0.5 - (y + h / 2)) * 100
  }

  return `translate(${translateX.toFixed(2)}%, ${translateY.toFixed(2)}%) scale(${scale.toFixed(4)}) rotate(${item.transform.rotation}deg)`
}

export function grade(look: Look): { filter: string; overlay: string } {
  const filters: Record<Look['grade'], string> = {
    none: 'none',
    warm: 'sepia(0.12) saturate(1.08) brightness(1.02)',
    cool: 'saturate(0.92) hue-rotate(-10deg) brightness(0.98)',
    'teal-orange': 'contrast(1.06) saturate(1.18) sepia(0.08)',
    bw: 'grayscale(1) contrast(1.06)',
    vintage: 'sepia(0.24) saturate(0.82) contrast(0.94)',
    punchy: 'contrast(1.12) saturate(1.14)',
    matte: 'contrast(0.94) saturate(0.9) brightness(1.03)',
  }
  const overlay =
    look.vignette > 0
      ? `radial-gradient(ellipse at center, transparent ${Math.round(52 + look.vignette * 20)}%, rgba(0,0,0,${look.vignette.toFixed(2)}) 100%)`
      : 'none'
  return { filter: filters[look.grade], overlay }
}
