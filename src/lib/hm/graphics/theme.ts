import { clamp, withAlpha } from '@/lib/hm/color'
import type { GraphicProps, GraphicTheme, PixelBox } from '@/lib/hm/graphics/types'

export function propString(props: GraphicProps, key: string, fallback = ''): string {
  const value = props[key]
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return fallback
}

export function propNumber(props: GraphicProps, key: string, fallback = 0): number {
  const value = props[key]
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

export function propList(props: GraphicProps, key: string): string[] {
  const value = props[key]
  if (Array.isArray(value)) return value.filter(Boolean)
  if (typeof value === 'string') {
    return value
      .split(/\n|,/)
      .map((entry) => entry.trim())
      .filter(Boolean)
  }
  return []
}

export function themeFor(
  props: GraphicProps,
  background: 'filled' | 'transparent' | 'none' = 'filled',
  opacity = 1,
): GraphicTheme {
  const accent = propString(props, 'accent', '#c084fc')
  const alpha = clamp(opacity, 0, 1)
  const filled = background === 'filled'
  const outlined = background === 'transparent'
  const panelAlpha = filled ? 0.86 * alpha : 0
  const softAlpha = filled ? 0.62 * alpha : 0
  const strokeAlpha = outlined ? 0.62 * alpha : filled ? 0.42 * alpha : 0
  return {
    accent,
    ink: '#ffffff',
    muted: 'rgba(255,255,255,0.68)',
    faint: 'rgba(255,255,255,0.38)',
    panel: `rgba(8,7,15,${panelAlpha.toFixed(3)})`,
    panelSoft: `rgba(12,10,23,${softAlpha.toFixed(3)})`,
    stroke: strokeAlpha > 0 ? withAlpha(accent, strokeAlpha) : 'rgba(0,0,0,0)',
    font: 'Montserrat, sans-serif',
    mono: '"JetBrains Mono", monospace',
  }
}

export function font(size: number, weight = 700, family = 'Montserrat, sans-serif'): string {
  return `${weight} ${Math.max(1, Math.round(size))}px ${family}`
}

export function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  box: PixelBox,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, box.w / 2, box.h / 2))
  ctx.beginPath()
  ctx.moveTo(box.x + r, box.y)
  ctx.lineTo(box.x + box.w - r, box.y)
  ctx.quadraticCurveTo(box.x + box.w, box.y, box.x + box.w, box.y + r)
  ctx.lineTo(box.x + box.w, box.y + box.h - r)
  ctx.quadraticCurveTo(box.x + box.w, box.y + box.h, box.x + box.w - r, box.y + box.h)
  ctx.lineTo(box.x + r, box.y + box.h)
  ctx.quadraticCurveTo(box.x, box.y + box.h, box.x, box.y + box.h - r)
  ctx.lineTo(box.x, box.y + r)
  ctx.quadraticCurveTo(box.x, box.y, box.x + r, box.y)
  ctx.closePath()
}

export function panel(
  ctx: CanvasRenderingContext2D,
  box: PixelBox,
  theme: GraphicTheme,
  radius = 12,
  soft = false,
): void {
  ctx.save()
  roundedRectPath(ctx, box, radius)
  ctx.fillStyle = soft ? theme.panelSoft : theme.panel
  ctx.fill()
  ctx.strokeStyle = theme.stroke
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.restore()
}

/** Largest font size (down to `min`) that keeps a single line inside `maxWidth`. */
export function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  weight = 700,
  family = 'Montserrat, sans-serif',
  min = 10,
): number {
  let size = Math.max(min, startSize)
  ctx.font = font(size, weight, family)
  const width = ctx.measureText(text).width
  if (width > maxWidth && width > 0) size = Math.max(min, Math.floor(size * (maxWidth / width)))
  ctx.font = font(size, weight, family)
  while (size > min && ctx.measureText(text).width > maxWidth) {
    size -= 1
    ctx.font = font(size, weight, family)
  }
  return size
}

/** Greedy word wrap with a hard line count and an ellipsis on the last line. */
export function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (current && ctx.measureText(next).width > maxWidth) {
      lines.push(current)
      current = word
      if (lines.length === maxLines) break
    } else {
      current = next
    }
  }
  if (lines.length < maxLines && current) lines.push(current)

  if (lines.length === maxLines) {
    const consumed = lines.join(' ').split(/\s+/).length
    if (consumed < words.length) {
      const last = lines[maxLines - 1] ?? ''
      let shortened = last
      while (shortened.length > 1 && ctx.measureText(`${shortened}…`).width > maxWidth) {
        shortened = shortened.slice(0, -1)
      }
      lines[maxLines - 1] = `${shortened.trimEnd()}…`
    }
  }
  return lines.length > 0 ? lines : ['']
}

export function ellipsize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let value = text
  while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) {
    value = value.slice(0, -1)
  }
  return `${value.trimEnd()}…`
}

export function formatNumber(value: number, decimals: number): string {
  const sign = value < 0 ? '-' : ''
  const fixed = Math.abs(value).toFixed(Math.max(0, Math.min(3, decimals)))
  const [whole = '0', fraction] = fixed.split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${sign}${fraction ? `${grouped}.${fraction}` : grouped}`
}

/** Stagger helper shared by templates: easeOutCubic over a fixed window. */
export function revealAt(local: number, index: number, delay = 0.05, step = 0.09): number {
  const value = clamp((local - delay - index * step) / 0.34, 0, 1)
  return 1 - (1 - value) ** 3
}
