import { withAlpha } from '@/lib/hm/color'
import { ease, clamp01 } from '@/lib/hm/ease'
import {
  fitFont,
  font,
  panel,
  propString,
  revealAt,
  wrapText,
} from '@/lib/hm/graphics/theme'
import type { TemplateArgs } from '@/lib/hm/graphics/types'

function lowerThird({ ctx, box, props, theme, reveal }: TemplateArgs): void {
  const title = propString(props, 'title', 'Maya Chen')
  const subtitle = propString(props, 'subtitle', 'Historian · Author')
  const tag = propString(props, 'tag', 'FEATURED')
  const pad = Math.min(24, box.h * 0.18)
  const barWidth = Math.max(3, box.h * 0.045)
  const inner: typeof box = { x: box.x, y: box.y, w: box.w, h: box.h }

  panel(ctx, inner, theme, Math.min(12, box.h * 0.08))
  ctx.save()
  ctx.fillStyle = theme.accent
  ctx.fillRect(box.x + pad * 0.55, box.y + pad, barWidth, (box.h - pad * 2) * ease(reveal))
  ctx.restore()

  const textX = box.x + pad * 0.55 + barWidth + pad * 0.7
  ctx.save()
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  ctx.font = font(Math.max(8, box.h * 0.075), 600, theme.mono)
  const tagWidth = tag ? ctx.measureText(tag.toUpperCase()).width + 14 : 0
  if (tag) {
    ctx.fillStyle = withAlpha(theme.accent, 0.16)
    ctx.fillRect(box.x + box.w - pad - tagWidth, box.y + pad * 0.78, tagWidth, box.h * 0.16)
    ctx.fillStyle = theme.accent
    ctx.fillText(tag.toUpperCase(), box.x + box.w - pad - 7, box.y + pad * 0.78 + box.h * 0.08)
  }

  const titleWidth = box.w - (textX - box.x) - pad - tagWidth - 12
  const titleSize = fitFont(
    ctx,
    title,
    Math.max(40, titleWidth),
    Math.min(box.h * 0.27, 40),
    800,
    theme.font,
    12,
  )
  ctx.textAlign = 'left'
  ctx.fillStyle = theme.ink
  ctx.font = font(titleSize, 800, theme.font)
  ctx.fillText(title, textX, box.y + box.h * 0.4)

  ctx.fillStyle = theme.muted
  ctx.font = font(Math.max(10, Math.min(box.h * 0.14, 18)), 500, theme.font)
  ctx.fillText(subtitle, textX, box.y + box.h * 0.7)
  ctx.restore()
}

function kineticTitle({ ctx, box, props, theme, local, reveal }: TemplateArgs): void {
  const text = propString(props, 'text', 'The city that changed everything')
  const highlight = propString(props, 'highlight', 'changed').toLowerCase()
  const kicker = propString(props, 'kicker', '')
  const top = box.y + (kicker ? box.h * 0.16 : 0)
  const availableHeight = box.h - (top - box.y)

  let size = Math.max(24, Math.min(availableHeight * 0.46, 88))
  ctx.font = font(size, 800, theme.font)
  let lines = wrapText(ctx, text, box.w, 2)
  let widest = Math.max(...lines.map((line) => ctx.measureText(line).width), 1)
  if (widest > box.w) size = Math.max(20, (size * box.w) / widest)
  ctx.font = font(size, 800, theme.font)
  lines = wrapText(ctx, text, box.w, 2)
  widest = Math.max(...lines.map((line) => ctx.measureText(line).width), 1)
  const lineHeight = size * 1.08
  const blockTop = top + Math.max(0, (availableHeight - lines.length * lineHeight) / 2)

  if (kicker) {
    ctx.save()
    ctx.fillStyle = theme.accent
    ctx.fillRect(box.x, box.y + box.h * 0.045, Math.min(46, box.w * 0.08) * ease(reveal), 2)
    ctx.font = font(Math.max(9, size * 0.18), 600, theme.mono)
    ctx.fillStyle = theme.accent
    ctx.textBaseline = 'middle'
    ctx.fillText(kicker.toUpperCase(), box.x + Math.min(58, box.w * 0.1), box.y + box.h * 0.045)
    ctx.restore()
  }

  ctx.save()
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.font = font(size, 800, theme.font)
  ctx.shadowColor = 'rgba(0,0,0,0.48)'
  ctx.shadowBlur = size * 0.18
  ctx.shadowOffsetY = size * 0.05
  let wordIndex = 0
  lines.forEach((line, lineIndex) => {
    const words = line.split(' ')
    const gap = size * 0.26
    const widths = words.map((word) => ctx.measureText(word).width)
    const total = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, words.length - 1)
    let x = box.x + Math.max(0, (box.w - total) / 2)
    const y = blockTop + lineIndex * lineHeight + lineHeight / 2

    words.forEach((word, indexInLine) => {
      const p = revealAt(local, wordIndex, 0.06, 0.075)
      const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '')
      const active = highlight.length > 0 && (clean === highlight || clean.includes(highlight))
      ctx.globalAlpha = p
      ctx.fillStyle = active ? theme.accent : theme.ink
      ctx.fillText(word, x, y + (1 - p) * size * 0.24)
      if (active) {
        const underline = clamp01((p - 0.55) / 0.45)
        ctx.fillStyle = withAlpha(theme.accent, 0.65)
        ctx.fillRect(x, y + size * 0.53, widths[indexInLine]! * underline, Math.max(2, size * 0.035))
      }
      x += widths[indexInLine]! + gap
      wordIndex += 1
    })
  })
  ctx.restore()
}

function chapterTitle({ ctx, box, props, theme, reveal }: TemplateArgs): void {
  const label = propString(props, 'label', 'CHAPTER 03').toUpperCase()
  const title = propString(props, 'title', 'A new frontier')
  const subtitle = propString(props, 'subtitle', '1900 — 1920')
  const pad = Math.min(22, box.h * 0.08)
  const barWidth = Math.max(3, box.h * 0.018)
  const textX = box.x + pad + barWidth + pad

  ctx.save()
  ctx.fillStyle = theme.accent
  ctx.fillRect(box.x + pad, box.y + pad, barWidth, (box.h - pad * 2) * ease(reveal))
  ctx.font = font(Math.max(9, Math.min(box.h * 0.08, 15)), 600, theme.mono)
  ctx.fillStyle = theme.accent
  ctx.textBaseline = 'middle'
  ctx.fillText(label, textX, box.y + box.h * 0.18)

  const titleSize = fitFont(
    ctx,
    title,
    box.w - (textX - box.x) - pad,
    Math.min(box.h * 0.3, 58),
    800,
    theme.font,
    14,
  )
  ctx.fillStyle = theme.ink
  ctx.font = font(titleSize, 800, theme.font)
  ctx.fillText(title, textX, box.y + box.h * 0.5)

  ctx.fillStyle = theme.muted
  ctx.font = font(Math.max(10, Math.min(box.h * 0.075, 15)), 500, theme.font)
  ctx.fillText(subtitle, textX, box.y + box.h * 0.76)
  ctx.restore()
}

function quoteCard({ ctx, box, props, theme, reveal }: TemplateArgs): void {
  const quote = propString(props, 'quote', propString(props, 'text', 'The streets were never quiet.'))
  const author = propString(props, 'author', propString(props, 'attribution', 'Maya Chen'))
  panel(ctx, box, theme, Math.min(14, box.h * 0.05))

  ctx.save()
  ctx.fillStyle = withAlpha(theme.accent, 0.18)
  ctx.font = font(Math.min(96, box.h * 0.3), 900, theme.font)
  ctx.textBaseline = 'top'
  ctx.fillText('“', box.x + box.w * 0.04, box.y + box.h * 0.005)

  ctx.strokeStyle = theme.accent
  ctx.lineWidth = Math.max(2, box.h * 0.008)
  ctx.beginPath()
  ctx.moveTo(box.x + box.w * 0.04, box.y + box.h * 0.9)
  ctx.lineTo(box.x + box.w * 0.04 + (box.w * 0.16) * ease(reveal), box.y + box.h * 0.9)
  ctx.stroke()

  const padding = Math.min(30, box.w * 0.055)
  const textX = box.x + padding
  const textWidth = box.w - padding * 2
  const authorSize = Math.max(10, Math.min(box.h * 0.065, 14))
  const quoteSize = fitFont(ctx, quote, textWidth, Math.min(box.h * 0.14, 34), 600, theme.font, 14)
  ctx.font = font(quoteSize, 600, theme.font)
  const lines = wrapText(ctx, quote, textWidth, 3)
  const lineHeight = quoteSize * 1.3
  const quoteTop = box.y + box.h * 0.25
  ctx.fillStyle = theme.ink
  ctx.textBaseline = 'middle'
  lines.forEach((line, index) => {
    ctx.fillText(line, textX, quoteTop + index * lineHeight)
  })

  ctx.fillStyle = theme.muted
  ctx.font = font(authorSize, 600, theme.font)
  ctx.fillText(`— ${author}`, textX, box.y + box.h - padding * 0.8)
  ctx.restore()
}

export const TITLE_TEMPLATES = {
  lowerThird,
  kineticTitle,
  chapterTitle,
  quoteCard,
}
