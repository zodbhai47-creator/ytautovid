import type { Timeline, Track, VideoItem } from '@/types/timeline'
import { drawCaptions } from '@/lib/hm/captions'
import { drawGraphicItem } from '@/lib/hm/graphics'
import { drawLook, lookFilter } from '@/lib/hm/look'
import { drawMapItem } from '@/lib/hm/maps/drawMap'
import { motionAt, sourceTimeAt } from '@/lib/hm/motion'
import { sourceSize, type FrameSource } from '@/lib/hm/source'
import { transitionAt, type TransitionState } from '@/lib/hm/transitions'

function paintBackdrop(ctx: CanvasRenderingContext2D, timeline: Timeline): void {
  const gradient = ctx.createLinearGradient(0, 0, timeline.width, timeline.height)
  gradient.addColorStop(0, '#0c0b14')
  gradient.addColorStop(0.55, '#07070c')
  gradient.addColorStop(1, '#030305')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, timeline.width, timeline.height)
  const glow = ctx.createRadialGradient(
    timeline.width * 0.72,
    timeline.height * 0.2,
    0,
    timeline.width * 0.72,
    timeline.height * 0.2,
    timeline.width * 0.7,
  )
  glow.addColorStop(0, 'rgba(168,85,247,0.08)')
  glow.addColorStop(1, 'rgba(168,85,247,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, timeline.width, timeline.height)
}

function coverRect(
  sourceWidth: number,
  sourceHeight: number,
  width: number,
  height: number,
): { x: number; y: number; w: number; h: number } {
  const sourceRatio = sourceWidth / sourceHeight
  const frameRatio = width / height
  if (sourceRatio > frameRatio) {
    const w = height * sourceRatio
    return { x: -w / 2, y: -height / 2, w, h: height }
  }
  const h = width / sourceRatio
  return { x: -width / 2, y: -h / 2, w: width, h }
}

const HOLD_TRANSITION: TransitionState = {
  alpha: 1,
  offsetX: 0,
  offsetY: 0,
  scale: 1,
  blur: 0,
  wipe: null,
}

interface Hit {
  item: VideoItem
  time: number
  hold: boolean
}

/**
 * Returns the active shot, or the nearest shot frozen at its last/first frame.
 * This is the safety net that removes black holes from older timelines: if a
 * gap exists, the previous B-roll is extended rather than exposing the void.
 */
function shotAt(track: Track, time: number): Hit | null {
  const sorted = track.items
    .filter((item): item is VideoItem => 'assetId' in item)
    .sort((left, right) => left.start - right.start)
  const active = sorted.find((item) => time >= item.start && time < item.end)
  if (active) return { item: active, time, hold: false }
  let previous: VideoItem | null = null
  let next: VideoItem | null = null
  for (const item of sorted) {
    if (item.end <= time && (!previous || item.end > previous.end)) previous = item
    if (item.start > time && (!next || item.start < next.start)) next = item
  }
  if (previous) {
    return { item: previous, time: Math.max(previous.start, previous.end - 0.001), hold: true }
  }
  if (next) {
    return { item: next, time: Math.min(next.end - 0.001, next.start + 0.001), hold: true }
  }
  return null
}

function drawVideoItem(
  ctx: CanvasRenderingContext2D,
  timeline: Timeline,
  item: VideoItem,
  time: number,
  sources: FrameSource,
  hold = false,
): void {
  const source = sources.getFrame(item.assetId, sourceTimeAt(item, time))
  if (!source) return
  const size = sourceSize(source)
  if (!size) return

  const transition = hold ? HOLD_TRANSITION : transitionAt(item, time, timeline.width, timeline.height)
  if (transition.alpha <= 0.002) return
  const motion = motionAt(item, time)
  const cover = coverRect(size.width, size.height, timeline.width, timeline.height)

  ctx.save()
  if (transition.wipe !== null) {
    ctx.beginPath()
    ctx.rect(0, 0, timeline.width * transition.wipe, timeline.height)
    ctx.clip()
  }
  ctx.globalAlpha = Math.min(1, transition.alpha)
  const grade = lookFilter(timeline.look)
  ctx.filter = transition.blur > 0
    ? `${grade === 'none' ? '' : `${grade} `}blur(${transition.blur.toFixed(1)}px)`
    : grade

  const offsetX = (item.transform.x - 0.5) * timeline.width + (motion.x / 100) * timeline.width
  const offsetY = (item.transform.y - 0.5) * timeline.height + (motion.y / 100) * timeline.height
  ctx.translate(
    timeline.width / 2 + offsetX + transition.offsetX,
    timeline.height / 2 + offsetY + transition.offsetY,
  )
  ctx.rotate((motion.rotation * Math.PI) / 180)
  ctx.scale(motion.scale * transition.scale, motion.scale * transition.scale)
  ctx.drawImage(source, cover.x, cover.y, cover.w, cover.h)
  ctx.restore()

  if (transition.overlay && transition.overlay.alpha > 0.002) {
    ctx.save()
    ctx.globalAlpha = transition.overlay.alpha
    ctx.fillStyle = transition.overlay.color
    ctx.fillRect(0, 0, timeline.width, timeline.height)
    ctx.restore()
  }
}

/**
 * The single renderer used by preview and export.
 *
 * Order: main/B-roll, maps, graphics, look, then captions. Every layer reads
 * the HyperMotion Timeline directly, so preview and export cannot drift apart.
 */
export function renderFrame(
  ctx: CanvasRenderingContext2D,
  timeline: Timeline,
  time: number,
  frameSources: FrameSource,
): void {
  const t = Math.max(0, Math.min(timeline.duration, time))
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  ctx.filter = 'none'
  ctx.clearRect(0, 0, timeline.width, timeline.height)
  paintBackdrop(ctx, timeline)

  const mainTrack = timeline.tracks.find((track) => track.type === 'main')
  const mainHidden = Boolean(timeline.trackState?.main?.hidden)
  const main = !mainHidden && mainTrack ? shotAt(mainTrack, t) : null
  if (main) drawVideoItem(ctx, timeline, main.item, main.time, frameSources, main.hold)

  const brollTrack = timeline.tracks.find((track) => track.type === 'broll')
  const brollHidden = Boolean(timeline.trackState?.broll?.hidden)
  const broll = !brollHidden && brollTrack ? shotAt(brollTrack, t) : null
  if (broll) {
    // In talking-head mode the main camera owns the gaps between cutaways.
    if (!broll.hold || !main) {
      drawVideoItem(ctx, timeline, broll.item, broll.time, frameSources, broll.hold)
    }
  }

  if (!timeline.trackState?.maps?.hidden) {
    for (const track of timeline.tracks) {
      if (track.type !== 'maps') continue
      for (const item of track.items) {
        if (t >= item.start && t < item.end) drawMapItem(ctx, item, t, timeline.width, timeline.height)
      }
    }
  }

  if (!timeline.trackState?.graphics?.hidden) {
    for (const track of timeline.tracks) {
      if (track.type !== 'graphics') continue
      for (const item of track.items) {
        if (t >= item.start && t < item.end) {
          drawGraphicItem(ctx, item, t, timeline.width, timeline.height)
        }
      }
    }
  }

  drawLook(ctx, timeline, t)
  if (!timeline.trackState?.captions?.hidden) drawCaptions(ctx, timeline, t)
  ctx.restore()
}

export type { FrameSource } from '@/lib/hm/source'
