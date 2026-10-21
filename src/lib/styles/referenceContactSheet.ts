import type { ReferenceFrame } from './referenceTypes'

const CELL_W = 320
const CELL_H = 180

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('A sampled reference frame could not be drawn.'))
    image.src = src
  })
}

function drawContained(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
): void {
  const scale = Math.min(CELL_W / image.width, CELL_H / image.height)
  const width = image.width * scale
  const height = image.height * scale
  ctx.drawImage(image, x + (CELL_W - width) / 2, y + (CELL_H - height) / 2, width, height)
}

/** Eight frames in reading order, labelled 1–8 for the vision prompt. */
export async function buildContactSheet(frames: ReferenceFrame[]): Promise<string> {
  const canvas = document.createElement('canvas')
  canvas.width = CELL_W * 4
  canvas.height = CELL_H * 2
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available in this browser.')
  ctx.fillStyle = '#050507'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const images = await Promise.all(frames.slice(0, 8).map((frame) => loadImage(frame.dataUrl)))
  images.forEach((image, index) => {
    const x = (index % 4) * CELL_W
    const y = Math.floor(index / 4) * CELL_H
    drawContained(ctx, image, x, y)
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'
    ctx.lineWidth = 1
    ctx.strokeRect(x + 0.5, y + 0.5, CELL_W - 1, CELL_H - 1)
    ctx.fillStyle = 'rgba(0,0,0,0.62)'
    ctx.fillRect(x + 8, y + 8, 30, 18)
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 11px "JetBrains Mono", monospace'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(index + 1), x + 21, y + 18)
    const time = frames[index]?.time ?? 0
    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    ctx.font = '500 9px "JetBrains Mono", monospace'
    ctx.textBaseline = 'bottom'
    ctx.fillText(`${time.toFixed(1)}s`, x + 10, y + CELL_H - 8)
  })

  return canvas.toDataURL('image/jpeg', 0.74)
}
