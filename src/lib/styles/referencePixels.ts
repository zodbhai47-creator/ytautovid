export interface FramePixels {
  avgRgb: [number, number, number]
  letterboxPercent: number
  topBar: number
  bottomBar: number
}

function luminance(data: Uint8ClampedArray, index: number): number {
  return 0.2126 * (data[index] ?? 0) + 0.7152 * (data[index + 1] ?? 0) + 0.0722 * (data[index + 2] ?? 0)
}

function rowIsBar(data: Uint8ClampedArray, width: number, y: number): boolean {
  let dark = 0
  let samples = 0
  for (let x = 0; x < width; x += 4) {
    const index = (y * width + x) * 4
    if (luminance(data, index) < 20) dark += 1
    samples += 1
  }
  return samples > 0 && dark / samples >= 0.94
}

/** Measures grade balance and uniform top/bottom bars from one canvas frame. */
export function measureFrame(canvas: HTMLCanvasElement): FramePixels {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return { avgRgb: [0, 0, 0], letterboxPercent: 0, topBar: 0, bottomBar: 0 }
  const width = canvas.width
  const height = canvas.height
  const data = ctx.getImageData(0, 0, width, height).data
  const limit = Math.max(2, Math.floor(height * 0.24))

  let topBar = 0
  while (topBar < limit && rowIsBar(data, width, topBar)) topBar += 1
  let bottomBar = 0
  while (bottomBar < limit && rowIsBar(data, width, height - 1 - bottomBar)) bottomBar += 1

  const top = topBar >= 2 ? topBar : 0
  const bottom = bottomBar >= 2 ? bottomBar : 0
  const contentTop = top > 0 ? top : 0
  const contentBottom = height - (bottom > 0 ? bottom : 0)
  let red = 0
  let green = 0
  let blue = 0
  let samples = 0
  for (let y = contentTop; y < contentBottom; y += 6) {
    for (let x = 0; x < width; x += 6) {
      const index = (y * width + x) * 4
      red += data[index] ?? 0
      green += data[index + 1] ?? 0
      blue += data[index + 2] ?? 0
      samples += 1
    }
  }

  return {
    avgRgb: samples
      ? [Math.round(red / samples), Math.round(green / samples), Math.round(blue / samples)]
      : [0, 0, 0],
    letterboxPercent: top > 0 && bottom > 0 ? ((top + bottom) / height) * 100 : 0,
    topBar: top,
    bottomBar: bottom,
  }
}
