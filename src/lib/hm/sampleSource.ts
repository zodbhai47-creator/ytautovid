import type { FrameSource } from '@/lib/hm/source'
import { SAMPLE_CLIPS } from '@/lib/hm/sampleTimeline'

const WIDTH = 1280
const HEIGHT = 720

const PALETTES: [string, string, string][] = [
  ['#1b1036', '#4c1d95', '#f0abfc'],
  ['#071f2a', '#0e7490', '#a5f3fc'],
  ['#2a120a', '#9a3412', '#fed7aa'],
  ['#081c13', '#166534', '#bbf7d0'],
  ['#20150a', '#a16207', '#fde68a'],
  ['#1f0b1c', '#9d174d', '#fbcfe8'],
  ['#0b1430', '#1d4ed8', '#bfdbfe'],
  ['#1a0f08', '#b45309', '#fde68a'],
  ['#111827', '#374151', '#e5e7eb'],
  ['#170d24', '#6d28d9', '#ddd6fe'],
]

/** Synthetic frames for /dev/render so motion can be inspected without uploads. */
export class SampleFrameSource implements FrameSource {
  private readonly canvases = new Map<string, HTMLCanvasElement>()

  private canvasFor(assetId: string): HTMLCanvasElement {
    const existing = this.canvases.get(assetId)
    if (existing) return existing
    const canvas = document.createElement('canvas')
    canvas.width = WIDTH
    canvas.height = HEIGHT
    this.canvases.set(assetId, canvas)
    return canvas
  }

  getFrame(assetId: string, srcTime: number): CanvasImageSource {
    const canvas = this.canvasFor(assetId)
    const ctx = canvas.getContext('2d')
    if (!ctx) return canvas
    const index = assetId === 'base' ? 0 : Math.max(0, Number(assetId.replace('clip-', '')) - 1)
    const palette = PALETTES[index % PALETTES.length]!
    const clip = SAMPLE_CLIPS[index % SAMPLE_CLIPS.length]

    const background = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT)
    background.addColorStop(0, palette[0])
    background.addColorStop(0.55, palette[1])
    background.addColorStop(1, '#030308')
    ctx.fillStyle = background
    ctx.fillRect(0, 0, WIDTH, HEIGHT)

    ctx.save()
    ctx.globalAlpha = 0.22
    ctx.strokeStyle = palette[2]
    ctx.lineWidth = 1
    for (let x = -HEIGHT; x < WIDTH + HEIGHT; x += 64) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x - HEIGHT, HEIGHT)
      ctx.stroke()
    }
    ctx.restore()

    const drift = (srcTime * 58) % WIDTH
    ctx.save()
    ctx.globalAlpha = 0.38
    ctx.fillStyle = palette[2]
    ctx.beginPath()
    ctx.arc(220 + drift * 0.6, 220, 150, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 0.16
    ctx.beginPath()
    ctx.arc(1030 - drift * 0.35, 520, 240, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    ctx.save()
    ctx.translate(WIDTH / 2, HEIGHT / 2)
    ctx.strokeStyle = palette[2]
    ctx.globalAlpha = 0.45
    ctx.lineWidth = 2
    ctx.strokeRect(-96, -96, 192, 192)
    ctx.beginPath()
    ctx.moveTo(-96, 0)
    ctx.lineTo(96, 0)
    ctx.moveTo(0, -96)
    ctx.lineTo(0, 96)
    ctx.stroke()
    ctx.restore()

    ctx.save()
    ctx.fillStyle = 'rgba(255,255,255,0.94)'
    ctx.font = '800 172px Montserrat, sans-serif'
    ctx.textBaseline = 'top'
    ctx.fillText(String(index + 1).padStart(2, '0'), 64, 68)
    ctx.font = '700 34px Montserrat, sans-serif'
    ctx.fillStyle = palette[2]
    ctx.fillText(assetId === 'base' ? 'BASE PLATE' : clip?.label.toUpperCase() ?? '', 70, 258)
    ctx.font = '500 20px "JetBrains Mono", monospace'
    ctx.fillStyle = 'rgba(255,255,255,0.62)'
    ctx.fillText(assetId === 'base' ? 'underlay · zoom drift' : clip?.motion ?? '', 70, 306)
    ctx.fillText(`src ${srcTime.toFixed(2)}s`, 70, HEIGHT - 104)
    ctx.restore()

    return canvas
  }

  destroy(): void {
    this.canvases.clear()
  }
}
