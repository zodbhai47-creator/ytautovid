import { clamp, withAlpha } from '@/lib/hm/color'
import { ease, clamp01 } from '@/lib/hm/ease'
import {
  ellipsize,
  fitFont,
  font,
  formatNumber,
  panel,
  propList,
  propNumber,
  propString,
  revealAt,
} from '@/lib/hm/graphics/theme'
import type { TemplateArgs } from '@/lib/hm/graphics/types'

function statCounter({ ctx, box, props, theme, local }: TemplateArgs): void {
  const value = propNumber(props, 'value', 87)
  const decimals = Math.max(0, Math.min(2, propNumber(props, 'decimals', 0)))
  const prefix = propString(props, 'prefix', '')
  const suffix = propString(props, 'suffix', '')
  const label = propString(props, 'label', 'of residents saw the change')
  const kicker = propString(props, 'kicker', 'BY 1920')
  const progress = ease(clamp01((local - 0.12) / 1.15))
  const current = value * progress
  const finalText = `${prefix}${formatNumber(value, decimals)}${suffix}`
  const currentText = `${prefix}${formatNumber(current, decimals)}${suffix}`
  const size = fitFont(
    ctx,
    finalText,
    box.w * 0.94,
    Math.min(box.h * 0.5, 108),
    800,
    theme.font,
    24,
  )

  ctx.save()
  ctx.fillStyle = theme.accent
  ctx.fillRect(box.x, box.y + box.h * 0.07, Math.min(42, box.w * 0.1) * ease(clamp01(local / 0.5)), 2)
  ctx.font = font(Math.max(9, Math.min(size * 0.18, 14)), 600, theme.mono)
  ctx.textBaseline = 'middle'
  ctx.fillStyle = theme.accent
  ctx.fillText(kicker.toUpperCase(), box.x + Math.min(54, box.w * 0.12), box.y + box.h * 0.07)

  ctx.fillStyle = theme.ink
  ctx.font = font(size, 800, theme.font)
  ctx.shadowColor = 'rgba(0,0,0,0.42)'
  ctx.shadowBlur = size * 0.16
  ctx.shadowOffsetY = size * 0.04
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(currentText, box.x, box.y + box.h * 0.72)

  ctx.shadowColor = 'transparent'
  ctx.fillStyle = theme.muted
  ctx.font = font(Math.max(11, Math.min(box.h * 0.09, 17)), 500, theme.font)
  ctx.fillText(label, box.x, box.y + box.h * 0.9)
  ctx.restore()
}

function bulletList({ ctx, box, props, theme, local }: TemplateArgs): void {
  const items = propList(props, 'items').slice(0, 5)
  const list = items.length > 0 ? items : ['Steel and rail', 'A million new arrivals', 'A city rewriting itself']
  const title = propString(props, 'title', '')
  panel(ctx, box, theme, Math.min(14, box.h * 0.035))
  const pad = Math.min(22, box.w * 0.055)
  const top = box.y + (title ? box.h * 0.15 : box.h * 0.08)
  const bodyHeight = box.h - (top - box.y) - box.h * 0.06
  const rowHeight = bodyHeight / list.length

  ctx.save()
  if (title) {
    ctx.font = font(Math.max(9, Math.min(box.h * 0.055, 13)), 600, theme.mono)
    ctx.fillStyle = theme.accent
    ctx.textBaseline = 'middle'
    ctx.fillText(title.toUpperCase(), box.x + pad, box.y + box.h * 0.075)
  }

  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  list.forEach((item, index) => {
    const p = revealAt(local, index, 0.08, 0.1)
    const y = top + index * rowHeight + rowHeight / 2
    ctx.globalAlpha = p
    ctx.strokeStyle = withAlpha(theme.accent, 0.8)
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(box.x + pad + 6, y, 5, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = theme.accent
    ctx.beginPath()
    ctx.arc(box.x + pad + 6, y, 2, 0, Math.PI * 2)
    ctx.fill()

    const textX = box.x + pad + 22
    const size = fitFont(
      ctx,
      item,
      box.w - (textX - box.x) - pad,
      Math.min(rowHeight * 0.42, 24),
      600,
      theme.font,
      10,
    )
    ctx.fillStyle = theme.ink
    ctx.font = font(size, 600, theme.font)
    ctx.fillText(item, textX + (1 - p) * 12, y)
    if (index < list.length - 1) {
      ctx.globalAlpha = p * 0.25
      ctx.fillStyle = theme.muted
      ctx.fillRect(textX, y + rowHeight / 2 - 1, box.w - (textX - box.x) - pad, 1)
    }
  })
  ctx.restore()
}

interface TimelineEvent {
  when: string
  label: string
}

function parseTimeline(items: string[]): TimelineEvent[] {
  const parsed = items.map((entry) => {
    const split = entry.indexOf('|')
    if (split < 0) return { when: '', label: entry.trim() }
    return { when: entry.slice(0, split).trim(), label: entry.slice(split + 1).trim() }
  })
  return parsed.slice(0, 6)
}

function timeline({ ctx, box, props, theme, local }: TemplateArgs): void {
  const parsed = parseTimeline(
    propList(props, 'items').length > 0
      ? propList(props, 'items')
      : ['1901|First line opens', '1920|The boom', '1955|The great rebuild', '1989|A new skyline', '2026|Next chapter'],
  )
  const title = propString(props, 'title', '')
  const lineY = box.y + box.h * 0.52
  const cellWidth = box.w / Math.max(1, parsed.length)
  const lineProgress = ease(clamp01((local - 0.08) / 0.8))

  ctx.save()
  if (title) {
    ctx.font = font(Math.max(9, Math.min(box.h * 0.09, 13)), 600, theme.mono)
    ctx.fillStyle = theme.accent
    ctx.textBaseline = 'middle'
    ctx.fillText(title.toUpperCase(), box.x, box.y + box.h * 0.1)
  }

  ctx.strokeStyle = withAlpha(theme.muted, 0.45)
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(box.x, lineY)
  ctx.lineTo(box.x + box.w * lineProgress, lineY)
  ctx.stroke()

  parsed.forEach((event, index) => {
    const p = revealAt(local, index, 0.12, 0.13)
    const x = box.x + cellWidth * (index + 0.5)
    ctx.globalAlpha = p
    ctx.fillStyle = theme.accent
    ctx.beginPath()
    ctx.arc(x, lineY, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = withAlpha(theme.accent, 0.2)
    ctx.beginPath()
    ctx.arc(x, lineY, 10, 0, Math.PI * 2)
    ctx.fill()

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = theme.accent
    ctx.font = font(Math.max(9, Math.min(cellWidth * 0.11, 13)), 600, theme.mono)
    ctx.fillText(event.when, x, lineY - box.h * 0.16)

    ctx.fillStyle = theme.ink
    ctx.font = font(Math.max(9, Math.min(cellWidth * 0.09, 15)), 600, theme.font)
    ctx.fillText(
      ellipsize(ctx, event.label, cellWidth * 0.88),
      x,
      lineY + box.h * 0.18,
    )
  })
  ctx.restore()
}

interface BarRow {
  label: string
  value: number
}

function parseBars(items: string[]): BarRow[] {
  return items
    .map((entry) => {
      const split = entry.lastIndexOf('|')
      if (split < 0) return { label: entry.trim(), value: 0 }
      return {
        label: entry.slice(0, split).trim(),
        value: Math.max(0, Number.parseFloat(entry.slice(split + 1)) || 0),
      }
    })
    .slice(0, 6)
}

function barCompare({ ctx, box, props, theme, local }: TemplateArgs): void {
  const items = propList(props, 'items')
  const rows = parseBars(
    items.length > 0 ? items : ['Housing|48', 'Industry|31', 'Parks|12', 'Transit|9'],
  )
  const title = propString(props, 'title', '')
  const suffix = propString(props, 'suffix', '')
  const configuredMax = propNumber(props, 'max', 0)
  const max = configuredMax > 0 ? configuredMax : Math.max(...rows.map((row) => row.value), 1)
  const highlight = propString(props, 'highlight', '').toLowerCase()
  panel(ctx, box, theme, Math.min(14, box.h * 0.035))

  const pad = Math.min(22, box.w * 0.05)
  const top = box.y + (title ? box.h * 0.17 : box.h * 0.08)
  const bodyHeight = box.h - (top - box.y) - box.h * 0.06
  const rowHeight = bodyHeight / Math.max(1, rows.length)

  ctx.save()
  if (title) {
    ctx.font = font(Math.max(9, Math.min(box.h * 0.055, 13)), 600, theme.mono)
    ctx.fillStyle = theme.accent
    ctx.textBaseline = 'middle'
    ctx.fillText(title.toUpperCase(), box.x + pad, box.y + box.h * 0.075)
  }

  rows.forEach((row, index) => {
    const p = revealAt(local, index, 0.08, 0.11)
    const y = top + index * rowHeight
    const labelY = y + rowHeight * 0.3
    const barY = y + rowHeight * 0.62
    const barHeight = Math.max(4, Math.min(10, rowHeight * 0.16))
    const active = highlight.length > 0 && row.label.toLowerCase().includes(highlight)
    ctx.globalAlpha = p
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.fillStyle = theme.ink
    const labelSize = fitFont(ctx, row.label, box.w * 0.55, Math.min(rowHeight * 0.27, 15), 600, theme.font, 9)
    ctx.font = font(labelSize, 600, theme.font)
    ctx.fillText(row.label, box.x + pad, labelY)

    ctx.textAlign = 'right'
    ctx.fillStyle = active ? theme.accent : theme.muted
    ctx.font = font(labelSize, 700, theme.mono)
    ctx.fillText(`${Math.round(row.value * p)}${suffix}`, box.x + box.w - pad, labelY)

    const track: typeof box = {
      x: box.x + pad,
      y: barY,
      w: box.w - pad * 2,
      h: barHeight,
    }
    ctx.fillStyle = withAlpha(theme.ink, 0.1)
    ctx.beginPath()
    ctx.roundRect(track.x, track.y, track.w, track.h, track.h / 2)
    ctx.fill()
    const fillWidth = Math.max(barHeight, track.w * clamp(row.value / max, 0, 1) * p)
    ctx.fillStyle = active ? theme.accent : withAlpha(theme.accent, 0.62)
    ctx.beginPath()
    ctx.roundRect(track.x, track.y, fillWidth, track.h, track.h / 2)
    ctx.fill()
  })
  ctx.restore()
}

export const DATA_TEMPLATES = {
  statCounter,
  bulletList,
  timeline,
  barCompare,
}
