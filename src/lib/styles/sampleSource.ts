import type { FrameSource } from '@/lib/hm/source'

const PALETTES = [
  ['#1e293b', '#0f172a', '#f472b6'],
  ['#3b1d5a', '#120b20', '#c084fc'],
  ['#123a3a', '#071817', '#5eead4'],
  ['#3f2412', '#170d07', '#fbbf24'],
  ['#1e2d52', '#090f1f', '#60a5fa'],
  ['#3c1626', '#16080f', '#fb7185'],
]

/** Synthetic colour plates keep Style Studio previews offline and decode-free. */
export class SampleFrameSource implements FrameSource {
  private cache = new Map<string, HTMLCanvasElement>()

  constructor(
    private readonly width: number,
    private readonly height: number,
    private readonly accent: string,
  ) {}

  getFrame(assetId: string): CanvasImageSource {
    const cached = this.cache.get(assetId)
    if (cached) return cached

    const canvas = document.createElement('canvas')
    canvas.width = this.width
    canvas.height = this.height
    const ctx = canvas.getContext('2d')!
    const match = /(\d+)$/.exec(assetId)
    const index = Number(match?.[1] ?? 1) - 1
    const palette = PALETTES[Math.abs(index) % PALETTES.length]!
    const broll = assetId.includes('broll')

    const gradient = ctx.createLinearGradient(0, 0, this.width, this.height)
    gradient.addColorStop(0, palette[0]!)
    gradient.addColorStop(0.55, palette[1]!)
    gradient.addColorStop(1, '#050507')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, this.width, this.height)

    const glow = ctx.createRadialGradient(
      this.width * (broll ? 0.68 : 0.36),
      this.height * 0.34,
      0,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72,
    )
    glow.addColorStop(0, `${palette[2]!}55`)
    glow.addColorStop(1, `${palette[2]!}00`)
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, this.width, this.height)

    ctx.save()
    ctx.globalAlpha = 0.16
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1
    const gap = Math.max(28, this.width / 18)
    for (let x = 0; x < this.width; x += gap) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, this.height)
      ctx.stroke()
    }
    for (let y = 0; y < this.height; y += gap) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(this.width, y)
      ctx.stroke()
    }
    ctx.restore()

    ctx.save()
    ctx.globalAlpha = 0.32
    ctx.fillStyle = palette[2]!
    ctx.beginPath()
    ctx.arc(
      this.width * (broll ? 0.72 : 0.68),
      this.height * 0.36,
      Math.min(this.width, this.height) * 0.17,
      0,
      Math.PI * 2,
    )
    ctx.fill()
    ctx.globalAlpha = 0.5
    ctx.strokeStyle = this.accent
    ctx.lineWidth = Math.max(2, this.height * 0.006)
    ctx.beginPath()
    ctx.arc(
      this.width * (broll ? 0.72 : 0.68),
      this.height * 0.36,
      Math.min(this.width, this.height) * 0.235,
      0,
      Math.PI * 2,
    )
    ctx.stroke()
    ctx.restore()

    ctx.fillStyle = 'rgba(0,0,0,0.25)'
    ctx.fillRect(0, this.height * 0.84, this.width, this.height * 0.16)

    const mono = Math.max(9, Math.round(this.height * 0.018))
    const label = Math.max(18, Math.round(this.height * 0.07))
    ctx.fillStyle = this.accent
    ctx.font = `700 ${mono}px "JetBrains Mono", monospace`
    ctx.textBaseline = 'top'
    ctx.fillText(broll ? `B-ROLL 0${index + 1}` : `MAIN 0${index + 1}`, this.width * 0.06, this.height * 0.07)

    ctx.fillStyle = 'rgba(255,255,255,0.92)'
    ctx.font = `800 ${label}px Montserrat, sans-serif`
    ctx.fillText(broll ? 'CUTAWAY' : 'SAMPLE', this.width * 0.06, this.height * 0.14)
    ctx.fillStyle = 'rgba(255,255,255,0.46)'
    ctx.font = `500 ${Math.max(8, Math.round(this.height * 0.015))}px "JetBrains Mono", monospace`
    ctx.fillText(`${this.width}×${this.height} · STYLE PREVIEW`, this.width * 0.06, this.height * 0.14 + label * 1.05)

    this.cache.set(assetId, canvas)
    return canvas
  }

  destroy(): void {
    this.cache.clear()
  }
}
