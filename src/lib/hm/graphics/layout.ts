import { withAlpha } from '@/lib/hm/color'
import { ease } from '@/lib/hm/ease'
import {
  fitFont,
  font,
  propString,
} from '@/lib/hm/graphics/theme'
import type { TemplateArgs } from '@/lib/hm/graphics/types'

/** Split-screen framing overlay; the underlying video stays visible through the tints. */
function splitScreen({ ctx, box, props, theme, reveal }: TemplateArgs): void {
  const left = propString(props, 'left', '1900')
  const right = propString(props, 'right', '2026')
  const leftSub = propString(props, 'leftSub', 'Horse and steam')
  const rightSub = propString(props, 'rightSub', 'Glass and light')
  const pad = Math.min(34, box.w * 0.035)
  const half = box.w / 2
  const p = ease(reveal)

  ctx.save()
  const leftTint = ctx.createLinearGradient(box.x, box.y, box.x + half, box.y)
  leftTint.addColorStop(0, 'rgba(4,4,10,0.38)')
  leftTint.addColorStop(1, 'rgba(4,4,10,0.04)')
  ctx.fillStyle = leftTint
  ctx.fillRect(box.x, box.y, half, box.h)

  const rightTint = ctx.createLinearGradient(box.x + half, box.y, box.x + box.w, box.y)
  rightTint.addColorStop(0, withAlpha(theme.accent, 0.04))
  rightTint.addColorStop(1, withAlpha(theme.accent, 0.24))
  ctx.fillStyle = rightTint
  ctx.fillRect(box.x + half, box.y, half, box.h)

  const centerX = box.x + half
  ctx.strokeStyle = withAlpha(theme.accent, 0.9)
  ctx.lineWidth = Math.max(1.5, box.w * 0.0018)
  ctx.beginPath()
  ctx.moveTo(centerX, box.y + box.h * 0.12)
  ctx.lineTo(centerX, box.y + box.h * (0.12 + 0.76 * p))
  ctx.stroke()

  ctx.fillStyle = theme.panel
  ctx.beginPath()
  ctx.arc(centerX, box.y + box.h * 0.5, Math.min(22, box.h * 0.055), 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = theme.stroke
  ctx.stroke()
  ctx.fillStyle = theme.accent
  ctx.font = font(Math.max(8, Math.min(box.h * 0.022, 11)), 600, theme.mono)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('VS', centerX, box.y + box.h * 0.5)

  const size = Math.min(box.h * 0.17, 56)
  const labelSize = fitFont(ctx, left, half - pad * 2, size, 800, theme.font, 16)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = theme.ink
  ctx.font = font(labelSize, 800, theme.font)
  ctx.shadowColor = 'rgba(0,0,0,0.45)'
  ctx.shadowBlur = 14
  ctx.fillText(left, box.x + pad, box.y + box.h * 0.24)

  const rightSize = fitFont(ctx, right, half - pad * 2, size, 800, theme.font, 16)
  ctx.textAlign = 'right'
  ctx.fillStyle = theme.accent
  ctx.font = font(rightSize, 800, theme.font)
  ctx.fillText(right, box.x + box.w - pad, box.y + box.h * 0.24)

  ctx.shadowColor = 'transparent'
  ctx.textBaseline = 'middle'
  ctx.font = font(Math.max(9, Math.min(box.h * 0.028, 14)), 600, theme.mono)
  ctx.textAlign = 'left'
  ctx.fillStyle = theme.muted
  ctx.fillText(leftSub.toUpperCase(), box.x + pad, box.y + box.h * 0.32)
  ctx.textAlign = 'right'
  ctx.fillText(rightSub.toUpperCase(), box.x + box.w - pad, box.y + box.h * 0.32)
  ctx.restore()
}

export const LAYOUT_TEMPLATES = {
  splitScreen,
}
