import type { CaptionStyle, Timeline, Word } from '@/types/timeline'
import { clamp01 } from '@/lib/hm/ease'

interface Line {
  words: Word[]
  text: string
}

function withAlpha(hex: string, alpha: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const value = Math.round(clamp01(alpha) * 255)
    .toString(16)
    .padStart(2, '0')
  return `${hex}${value}`
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + width - r, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + r)
  ctx.lineTo(x + width, y + height - r)
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
  ctx.lineTo(x + r, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function wrap(words: Word[], style: CaptionStyle): Line[] {
  const lines: Line[] = []
  let current: Word[] = []
  let chars = 0

  const flush = () => {
    if (current.length === 0) return
    const text = current
      .map((word) => (style.case === 'upper' ? word.text.toUpperCase() : word.text))
      .join(' ')
    lines.push({ words: current, text })
    current = []
    chars = 0
  }

  for (const word of words) {
    const length = word.text.length + (current.length > 0 ? 1 : 0)
    if (current.length > 0 && (current.length >= style.maxWords || chars + length > style.maxChars)) {
      flush()
    }
    current.push(word)
    chars += length
  }
  flush()

  if (lines.length > style.maxLines) {
    // Caption groups are authored to fit; if a foreign timeline exceeds the
    // limit, keep the last line rather than dropping spoken words silently.
    const kept = lines.slice(0, style.maxLines)
    kept[kept.length - 1] = lines[lines.length - 1]!
    return kept
  }
  return lines
}

function fontFor(style: CaptionStyle, size: number): string {
  return `${style.weight} ${size}px "${style.font}", Montserrat, sans-serif`
}

interface Glyph {
  text: string
  width: number
  active: boolean
}

/** Caption groups hard-cut in and out; no pop, bounce or scale animation. */
export function drawCaptions(ctx: CanvasRenderingContext2D, timeline: Timeline, time: number): void {
  if (!timeline.captions.enabled) return
  const group = timeline.captions.groups.find((item) => time >= item.start && time < item.end)
  if (!group) return

  const style = timeline.captions.style
  const [start, end] = group.wordIdx
  const words = timeline.words.slice(start, end + 1)
  if (words.length === 0) return

  const lines = wrap(words, style)
  let size = style.size
  ctx.save()
  ctx.font = fontFor(style, size)
  const widest = Math.max(...lines.map((line) => ctx.measureText(line.text).width), 1)
  const maxWidth = timeline.width * 0.88
  if (widest > maxWidth) size = Math.max(18, Math.floor(size * (maxWidth / widest)))

  ctx.font = fontFor(style, size)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.miterLimit = 2
  ctx.shadowColor = `rgba(0,0,0,${Math.min(0.9, 0.35 + (style.shadow ?? 0) * 0.55).toFixed(2)})`
  ctx.shadowBlur = Math.max(0, (style.shadow ?? 0) * size * 0.4)
  ctx.shadowOffsetY = Math.max(0, size * 0.045)

  if (style.animation === 'fade') {
    const alpha = Math.min(
      1,
      clamp01((time - group.start) / 0.12),
      clamp01((group.end - time) / 0.12),
    )
    if (alpha <= 0) {
      ctx.restore()
      return
    }
    ctx.globalAlpha = alpha
  }

  const lineHeight = size * 1.12
  const blockHeight = lines.length * lineHeight
  const centerY = timeline.height * style.posY
  const top = centerY - blockHeight / 2
  const padding = style.bg ? style.bg.padding : 0
  const radius = style.bg ? style.bg.radius : 0

  lines.forEach((line, lineIndex) => {
    const y = top + lineIndex * lineHeight + lineHeight / 2
    const lineWidth = ctx.measureText(line.text).width
    const centerX = timeline.width / 2

    if (style.bg) {
      ctx.save()
      ctx.shadowColor = 'transparent'
      ctx.fillStyle = withAlpha(style.bg.color, style.bg.opacity)
      roundedRect(
        ctx,
        centerX - lineWidth / 2 - padding,
        y - lineHeight / 2 - padding * 0.16,
        lineWidth + padding * 2,
        lineHeight + padding * 0.32,
        radius,
      )
      ctx.fill()
      ctx.restore()
    }

    const glyphs: Glyph[] = []
    let cursor = centerX - lineWidth / 2
    line.words.forEach((word, wordIndex) => {
      const text = style.case === 'upper' ? word.text.toUpperCase() : word.text
      const width = ctx.measureText(text).width
      const active = time >= word.start && time < word.end
      glyphs.push({ text, width, active })
      cursor += width + (wordIndex < line.words.length - 1 ? ctx.measureText(' ').width : 0)
    })

    let x = centerX - lineWidth / 2
    glyphs.forEach((glyph, glyphIndex) => {
      if (style.stroke > 0) {
        ctx.strokeStyle = style.strokeColor
        ctx.lineWidth = style.stroke
        ctx.strokeText(glyph.text, x, y)
      }
      ctx.fillStyle = glyph.active && style.activeColor ? style.activeColor : style.color
      ctx.fillText(glyph.text, x, y)
      x += glyph.width + (glyphIndex < glyphs.length - 1 ? ctx.measureText(' ').width : 0)
    })
  })

  ctx.restore()
}
