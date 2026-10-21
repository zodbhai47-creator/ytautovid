import type { GraphicItem, GraphicTemplate } from '@/types/timeline'
import { clamp } from '@/lib/hm/color'
import { ease } from '@/lib/hm/ease'
import { BADGE_TEMPLATES } from '@/lib/hm/graphics/badges'
import { CALLOUT_TEMPLATES } from '@/lib/hm/graphics/callouts'
import { DATA_TEMPLATES } from '@/lib/hm/graphics/data'
import { LAYOUT_TEMPLATES } from '@/lib/hm/graphics/layout'
import { themeFor } from '@/lib/hm/graphics/theme'
import { TITLE_TEMPLATES } from '@/lib/hm/graphics/titles'
import type { TemplateDraw } from '@/lib/hm/graphics/types'

const REGISTRY: Record<GraphicTemplate, TemplateDraw> = {
  lowerThird: TITLE_TEMPLATES.lowerThird,
  kineticTitle: TITLE_TEMPLATES.kineticTitle,
  chapterTitle: TITLE_TEMPLATES.chapterTitle,
  quoteCard: TITLE_TEMPLATES.quoteCard,
  statCounter: DATA_TEMPLATES.statCounter,
  bulletList: DATA_TEMPLATES.bulletList,
  timeline: DATA_TEMPLATES.timeline,
  barCompare: DATA_TEMPLATES.barCompare,
  callout: CALLOUT_TEMPLATES.callout,
  progressBar: CALLOUT_TEMPLATES.progressBar,
  highlightBox: CALLOUT_TEMPLATES.highlightBox,
  splitScreen: LAYOUT_TEMPLATES.splitScreen,
  dateStamp: BADGE_TEMPLATES.dateStamp,
  sourceTag: BADGE_TEMPLATES.sourceTag,
  subscribeCta: BADGE_TEMPLATES.subscribeCta,
}

export const GRAPHIC_TEMPLATES = Object.keys(REGISTRY) as GraphicTemplate[]

export const GRAPHIC_LABELS: Record<GraphicTemplate, string> = {
  lowerThird: 'Lower third',
  kineticTitle: 'Kinetic title',
  chapterTitle: 'Chapter title',
  quoteCard: 'Quote card',
  statCounter: 'Stat counter',
  bulletList: 'Bullet list',
  timeline: 'Timeline',
  barCompare: 'Bar compare',
  callout: 'Callout',
  progressBar: 'Progress bar',
  highlightBox: 'Highlight box',
  splitScreen: 'Split screen',
  dateStamp: 'Date stamp',
  sourceTag: 'Source tag',
  subscribeCta: 'Subscribe CTA',
}

const ENTER_SECONDS = 0.38
const EXIT_SECONDS = 0.32

/**
 * Draw one graphic item. Templates are deterministic functions of timeline
 * time; the wrapper supplies the shared enter/exit treatment.
 */
export function drawGraphicItem(
  ctx: CanvasRenderingContext2D,
  item: GraphicItem,
  time: number,
  canvasWidth: number,
  canvasHeight: number,
): void {
  const local = time - item.start
  const remaining = item.end - time
  const enter = item.animIn === 'none' ? 1 : ease(clamp(local / ENTER_SECONDS, 0, 1))
  const exit = item.animOut === 'none' ? 1 : ease(clamp(remaining / EXIT_SECONDS, 0, 1))
  const box = {
    x: item.box.x * canvasWidth,
    y: item.box.y * canvasHeight,
    w: Math.max(1, item.box.w * canvasWidth),
    h: Math.max(1, item.box.h * canvasHeight),
  }

  let alpha = 1
  let offsetX = 0
  let offsetY = 0
  let clipWidth = box.w
  let clipHeight = box.h

  if (item.animIn === 'fade') alpha *= enter
  if (item.animIn === 'slide-up') {
    offsetY += (1 - enter) * box.h * 0.3
    alpha *= Math.min(1, enter * 1.7)
  }
  if (item.animIn === 'slide-left') {
    offsetX -= (1 - enter) * Math.min(56, box.w * 0.12)
    alpha *= Math.min(1, enter * 1.7)
  }
  if (item.animIn === 'wipe' || item.animIn === 'type') {
    clipWidth *= enter
    alpha *= Math.min(1, enter * 3)
  }

  if (item.animOut === 'fade') alpha *= exit
  if (item.animOut === 'slide-down') {
    offsetY += (1 - exit) * box.h * 0.22
    alpha *= Math.min(1, exit * 1.7)
  }
  if (item.animOut === 'wipe') clipWidth *= exit

  const clipped =
    item.animIn === 'wipe' ||
    item.animIn === 'type' ||
    item.animOut === 'wipe'
  if (alpha <= 0.002 || (clipped && clipWidth <= 0.5) || clipHeight <= 0.5) return

  ctx.save()
  if (clipped) {
    ctx.beginPath()
    ctx.rect(box.x, box.y, clipWidth, clipHeight)
    ctx.clip()
  }
  ctx.globalAlpha *= alpha
  ctx.translate(offsetX, offsetY)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  REGISTRY[item.template]({
    ctx,
    box,
    props: item.props,
    local,
    theme: themeFor(item.props, item.background ?? 'filled', item.backgroundOpacity ?? 1),
    reveal: enter,
  })
  ctx.restore()
}
