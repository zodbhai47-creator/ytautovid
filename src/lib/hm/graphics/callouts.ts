import { clamp, withAlpha } from '@/lib/hm/color'
import { ease, clamp01 } from '@/lib/hm/ease'
import {
  fitFont,
  font,
  panel,
  propNumber,
  propString,
  wrapText,
} from '@/lib/hm/graphics/theme'
import type { TemplateArgs } from '@/lib/hm/graphics/types'

function callout({ ctx, box, props, theme, local }: TemplateArgs): void {
  const title = propString(props, 'title', 'Look closer')
  const text = propString(props, 'text', 'The old station clock still keeps the city’s time.')
  const pointerX = box.x + Math.min(box.w * 0.16, 44)

  ctx.save()
  ctx.fillStyle = theme.panel
  ctx.beginPath()
  ctx.moveTo(pointerX - 9, box.y + box.h - 1)
  ctx.lineTo(pointerX + 4, box.y + box.h - 1)
  ctx.lineTo(pointerX - 14, box.y + box.h + 14)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  panel(ctx, box, theme, Math.min(12, box.h * 0.12))
  const pad = Math.min(20, box.w * 0.05)
  const dotPulse = 0.55 + 0.45 * Math.sin(local * 2.2)
  ctx.save()
  ctx.fillStyle = withAlpha(theme.accent, 0.22 * dotPulse)
  ctx.beginPath()
  ctx.arc(box.x + pad + 5, box.y + box.h * 0.29, 10, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = theme.accent
  ctx.beginPath()
  ctx.arc(box.x + pad + 5, box.y + box.h * 0.29, 4, 0, Math.PI * 2)
  ctx.fill()

  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.font = font(Math.max(8, Math.min(box.h * 0.1, 12)), 600, theme.mono)
  ctx.fillStyle = theme.accent
  ctx.fillText(title.toUpperCase(), box.x + pad + 20, box.y + box.h * 0.29)

  const textWidth = box.w - pad * 2
  const size = fitFont(ctx, text, textWidth, Math.min(box.h * 0.16, 20), 500, theme.font, 10)
  ctx.font = font(size, 500, theme.font)
  const lines = wrapText(ctx, text, textWidth, 2)
  ctx.fillStyle = theme.ink
  lines.forEach((line, index) => {
    ctx.fillText(line, box.x + pad, box.y + box.h * 0.6 + index * size * 1.3)
  })
  ctx.restore()
}

function progressBar({ ctx, box, props, theme, local }: TemplateArgs): void {
  const label = propString(props, 'label', 'Restoration')
  const value = clamp(propNumber(props, 'value', 72), 0, 100)
  const suffix = propString(props, 'suffix', '%')
  const p = ease(clamp01((local - 0.08) / 0.95))
  const barY = box.y + box.h * 0.62
  const barHeight = Math.max(4, Math.min(9, box.h * 0.14))
  const barWidth = box.w * 0.82
  const size = Math.max(10, Math.min(box.h * 0.24, 17))

  ctx.save()
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillStyle = theme.ink
  ctx.font = font(size, 600, theme.font)
  ctx.fillText(label, box.x, box.y + box.h * 0.28)
  ctx.textAlign = 'right'
  ctx.fillStyle = theme.accent
  ctx.font = font(size, 700, theme.mono)
  ctx.fillText(`${Math.round(value * p)}${suffix}`, box.x + barWidth, box.y + box.h * 0.28)

  ctx.fillStyle = withAlpha(theme.ink, 0.13)
  ctx.beginPath()
  ctx.roundRect(box.x, barY, barWidth, barHeight, barHeight / 2)
  ctx.fill()
  ctx.fillStyle = theme.accent
  ctx.beginPath()
  ctx.roundRect(box.x, barY, Math.max(barHeight, barWidth * (value / 100) * p), barHeight, barHeight / 2)
  ctx.fill()
  ctx.fillStyle = withAlpha(theme.accent, 0.25)
  ctx.beginPath()
  ctx.arc(box.x + barWidth * (value / 100) * p, barY + barHeight / 2, barHeight * 0.9, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function highlightBox({ ctx, box, props, theme, local, reveal }: TemplateArgs): void {
  const label = propString(props, 'label', '')
  const arm = Math.min(box.w, box.h) * 0.16
  const p = ease(reveal)
  const pulse = 0.72 + 0.28 * Math.sin(local * 2.1)
  const inset = 2
  const left = box.x + inset
  const top = box.y + inset
  const right = box.x + box.w - inset
  const bottom = box.y + box.h - inset

  ctx.save()
  ctx.strokeStyle = withAlpha(theme.accent, 0.2)
  ctx.lineWidth = 1
  ctx.setLineDash([4, 6])
  ctx.strokeRect(left, top, box.w - inset * 2, box.h - inset * 2)
  ctx.setLineDash([])
  ctx.strokeStyle = withAlpha(theme.accent, pulse)
  ctx.lineWidth = Math.max(2, Math.min(4, box.h * 0.012))
  ctx.shadowColor = withAlpha(theme.accent, 0.7)
  ctx.shadowBlur = 16

  const corners: [number, number, number, number][] = [
    [left, top, 1, 1],
    [right, top, -1, 1],
    [left, bottom, 1, -1],
    [right, bottom, -1, -1],
  ]
  for (const [x, y, sx, sy] of corners) {
    ctx.beginPath()
    ctx.moveTo(x, y + sy * arm * p)
    ctx.lineTo(x, y)
    ctx.lineTo(x + sx * arm * p, y)
    ctx.stroke()
  }
  ctx.shadowColor = 'transparent'

  if (label) {
    const size = Math.max(8, Math.min(box.h * 0.07, 12))
    ctx.font = font(size, 600, theme.mono)
    const width = ctx.measureText(label.toUpperCase()).width + 14
    const labelY = top + size * 0.45
    ctx.fillStyle = theme.panel
    ctx.beginPath()
    ctx.roundRect(left, labelY, width, size * 1.35, 3)
    ctx.fill()
    ctx.fillStyle = theme.accent
    ctx.textBaseline = 'middle'
    ctx.fillText(label.toUpperCase(), left + 7, labelY + size * 0.7)
  }
  ctx.restore()
}

export const CALLOUT_TEMPLATES = {
  callout,
  progressBar,
  highlightBox,
}
