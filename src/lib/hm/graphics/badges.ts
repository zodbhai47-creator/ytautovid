import { inkOn, withAlpha } from '@/lib/hm/color'
import {
  fitFont,
  font,
  panel,
  propString,
} from '@/lib/hm/graphics/theme'
import type { TemplateArgs } from '@/lib/hm/graphics/types'

function dateStamp({ ctx, box, props, theme }: TemplateArgs): void {
  const date = propString(props, 'date', 'OCT 20, 2026')
  const label = propString(props, 'label', 'FILED')
  panel(ctx, box, theme, Math.min(8, box.h * 0.1))
  const pad = Math.min(16, box.w * 0.04)
  const accentWidth = Math.max(3, box.w * 0.012)

  ctx.save()
  ctx.fillStyle = theme.accent
  ctx.fillRect(box.x + pad, box.y + box.h * 0.2, accentWidth, box.h * 0.6)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = theme.accent
  ctx.font = font(Math.max(8, Math.min(box.h * 0.16, 11)), 600, theme.mono)
  ctx.fillText(label.toUpperCase(), box.x + pad + accentWidth + 9, box.y + box.h * 0.32)
  const size = fitFont(
    ctx,
    date,
    box.w - pad * 2 - accentWidth - 9,
    Math.min(box.h * 0.36, 22),
    700,
    theme.font,
    9,
  )
  ctx.fillStyle = theme.ink
  ctx.font = font(size, 700, theme.font)
  ctx.fillText(date, box.x + pad + accentWidth + 9, box.y + box.h * 0.67)
  ctx.restore()
}

function sourceTag({ ctx, box, props, theme }: TemplateArgs): void {
  const source = propString(props, 'source', 'CITY ARCHIVE')
  const license = propString(props, 'license', 'CC BY 4.0')
  const author = propString(props, 'author', 'Maya Chen')
  panel(ctx, box, theme, Math.min(9, box.h * 0.12), true)
  const pad = Math.min(14, box.w * 0.04)
  const textX = box.x + pad + 16

  ctx.save()
  ctx.fillStyle = withAlpha(theme.accent, 0.24)
  ctx.beginPath()
  ctx.arc(box.x + pad + 4, box.y + box.h / 2, 5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = theme.accent
  ctx.beginPath()
  ctx.arc(box.x + pad + 4, box.y + box.h / 2, 2, 0, Math.PI * 2)
  ctx.fill()

  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  const sourceSize = Math.max(8, Math.min(box.h * 0.19, 12))
  ctx.font = font(sourceSize, 700, theme.mono)
  ctx.fillStyle = theme.ink
  ctx.fillText(source.toUpperCase(), textX, box.y + box.h * 0.36)

  const meta = [license, author].filter(Boolean).join('  ·  ')
  const metaSize = Math.max(7, Math.min(box.h * 0.14, 10))
  ctx.font = font(metaSize, 500, theme.mono)
  ctx.fillStyle = theme.muted
  ctx.fillText(meta, textX, box.y + box.h * 0.68)
  ctx.restore()
}

function subscribeCta({ ctx, box, props, theme, local }: TemplateArgs): void {
  const label = propString(props, 'label', 'Subscribe for more')
  const handle = propString(props, 'handle', '@autoedit.studio')
  const radius = box.h / 2
  const pulse = 0.5 + 0.5 * Math.sin(local * 2.8)
  const textColor = inkOn(theme.accent)

  ctx.save()
  ctx.shadowColor = withAlpha(theme.accent, 0.35 + 0.2 * pulse)
  ctx.shadowBlur = 24
  ctx.fillStyle = theme.accent
  ctx.beginPath()
  ctx.roundRect(box.x, box.y, box.w, box.h, radius)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  const iconX = box.x + box.h * 0.56
  const iconY = box.y + box.h / 2
  ctx.fillStyle = withAlpha(textColor, 0.18)
  ctx.beginPath()
  ctx.arc(iconX, iconY, box.h * 0.27, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = textColor
  ctx.beginPath()
  ctx.moveTo(iconX - box.h * 0.07, iconY - box.h * 0.1)
  ctx.lineTo(iconX + box.h * 0.12, iconY)
  ctx.lineTo(iconX - box.h * 0.07, iconY + box.h * 0.1)
  ctx.closePath()
  ctx.fill()

  const textX = box.x + box.h * 1.02
  const maxTextWidth = box.x + box.w - textX - box.h * 0.25
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  const labelSize = fitFont(ctx, label, maxTextWidth, Math.min(box.h * 0.28, 21), 700, theme.font, 9)
  ctx.fillStyle = textColor
  ctx.font = font(labelSize, 700, theme.font)
  ctx.fillText(label, textX, box.y + box.h * 0.4)
  ctx.fillStyle = withAlpha(textColor, 0.7)
  ctx.font = font(Math.max(8, Math.min(box.h * 0.17, 11)), 500, theme.mono)
  ctx.fillText(handle, textX, box.y + box.h * 0.68)
  ctx.restore()
}

export const BADGE_TEMPLATES = {
  dateStamp,
  sourceTag,
  subscribeCta,
}
