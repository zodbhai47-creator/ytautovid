import type { Look, Timeline } from '@/types/timeline'

export function lookFilter(look: Look): string {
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
  return filters[look.grade]
}

interface Tint {
  from: string
  to: string
  mode: GlobalCompositeOperation
}

function tintFor(grade: Look['grade']): Tint | null {
  switch (grade) {
    case 'warm':
      return { from: 'rgba(255,158,70,0.20)', to: 'rgba(255,90,40,0.06)', mode: 'soft-light' }
    case 'cool':
      return { from: 'rgba(57,144,255,0.18)', to: 'rgba(20,50,120,0.08)', mode: 'soft-light' }
    case 'teal-orange':
      return { from: 'rgba(255,126,55,0.18)', to: 'rgba(0,176,190,0.15)', mode: 'soft-light' }
    case 'vintage':
      return { from: 'rgba(255,210,140,0.16)', to: 'rgba(70,45,20,0.10)', mode: 'soft-light' }
    case 'punchy':
      return { from: 'rgba(255,70,90,0.08)', to: 'rgba(0,40,120,0.08)', mode: 'soft-light' }
    default:
      return null
  }
}

let grainTile: HTMLCanvasElement | null = null

function noise(): HTMLCanvasElement | null {
  if (grainTile) return grainTile
  if (typeof document === 'undefined') return null
  const tile = document.createElement('canvas')
  tile.width = 96
  tile.height = 96
  const ctx = tile.getContext('2d')
  if (!ctx) return null
  let seed = 0x9e3779b9
  for (let index = 0; index < 2600; index += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    const x = seed % tile.width
    seed = (seed * 1664525 + 1013904223) >>> 0
    const y = seed % tile.height
    seed = (seed * 1664525 + 1013904223) >>> 0
    const light = seed % 2 === 0
    ctx.fillStyle = light ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.35)'
    ctx.fillRect(x, y, 1, 1)
  }
  grainTile = tile
  return tile
}

/** Grade/tint, vignette, film grain and letterbox. Captions are drawn after this. */
export function drawLook(ctx: CanvasRenderingContext2D, timeline: Timeline, time: number): void {
  const { width, height } = timeline
  const look = timeline.look
  const tint = tintFor(look.grade)

  if (tint) {
    ctx.save()
    ctx.globalCompositeOperation = tint.mode
    const gradient = ctx.createLinearGradient(0, 0, width, height)
    gradient.addColorStop(0, tint.from)
    gradient.addColorStop(1, tint.to)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)
    ctx.restore()
  }

  if (look.vignette > 0) {
    ctx.save()
    const radius = Math.hypot(width, height) / 2
    const gradient = ctx.createRadialGradient(width / 2, height / 2, radius * 0.36, width / 2, height / 2, radius)
    gradient.addColorStop(0, 'rgba(0,0,0,0)')
    gradient.addColorStop(0.68, `rgba(0,0,0,${(look.vignette * 0.22).toFixed(3)})`)
    gradient.addColorStop(1, `rgba(0,0,0,${look.vignette.toFixed(3)})`)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)
    ctx.restore()
  }

  if (look.grain > 0) {
    const tile = noise()
    if (tile) {
      const pattern = ctx.createPattern(tile, 'repeat')
      if (pattern) {
        ctx.save()
        ctx.globalAlpha = Math.min(0.22, look.grain * 0.22)
        ctx.translate(-((time * 43) % tile.width), -((time * 71) % tile.height))
        ctx.fillStyle = pattern
        ctx.fillRect(0, 0, width + tile.width, height + tile.height)
        ctx.restore()
      }
    }
  }

  if (look.letterbox) {
    const bar = Math.round(height * 0.07)
    ctx.save()
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, width, bar)
    ctx.fillRect(0, height - bar, width, bar)
    ctx.restore()
  }
}
