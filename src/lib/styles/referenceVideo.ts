import type { Aspect } from '@/types/timeline'
import { buildContactSheet } from './referenceContactSheet'
import { scanReferenceCuts } from './referenceCuts'
import { measureFrame } from './referencePixels'
import type { ReferenceAnalysis, ReferenceFrame, ReferenceProgress } from './referenceTypes'

const MAX_SECONDS = 180
const FRAME_COUNT = 8

function abortError(): Error {
  const error = new Error('Reference analysis was cancelled.')
  error.name = 'AbortError'
  return error
}

function waitFor(
  target: HTMLMediaElement,
  event: 'loadedmetadata' | 'loadeddata' | 'seeked',
  signal: AbortSignal,
  timeoutMs: number,
): Promise<void> {
  return new Promise((resolve, reject) => {
    let done = false
    const finish = (error?: Error) => {
      if (done) return
      done = true
      window.clearTimeout(timer)
      target.removeEventListener(event, onReady)
      target.removeEventListener('error', onError)
      signal.removeEventListener('abort', onAbort)
      if (error) reject(error)
      else resolve()
    }
    const onReady = () => finish()
    const onError = () => finish(new Error('The browser could not decode this reference video.'))
    const onAbort = () => finish(abortError())
    const timer = window.setTimeout(
      () => finish(new Error('Reading the reference video timed out. Try an MP4/WebM under three minutes.')),
      timeoutMs,
    )
    target.addEventListener(event, onReady, { once: true })
    target.addEventListener('error', onError, { once: true })
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

async function seek(video: HTMLVideoElement, time: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) throw abortError()
  video.pause()
  const target = Math.max(0, Math.min(video.duration - 0.02, time))
  if (Math.abs(video.currentTime - target) < 0.02 && video.readyState >= 2) return
  const ready = waitFor(video, 'seeked', signal, 8_000)
  video.currentTime = target
  await ready
}

function nearestAspect(width: number, height: number): Aspect {
  const ratio = width / height
  const choices: { aspect: Aspect; ratio: number }[] = [
    { aspect: '16:9', ratio: 16 / 9 },
    { aspect: '9:16', ratio: 9 / 16 },
    { aspect: '1:1', ratio: 1 },
    { aspect: '4:5', ratio: 4 / 5 },
  ]
  return choices.sort(
    (left, right) => Math.abs(left.ratio - ratio) - Math.abs(right.ratio - ratio),
  )[0]!.aspect
}

function looksLikeVideo(file: File): boolean {
  return file.type.startsWith('video/') || /\.(mp4|mov|webm|m4v)$/i.test(file.name)
}

/**
 * Reads a reference locally: 10 fps cut scan, eight vision frames, grade and
 * letterbox statistics, then a labelled contact sheet. Nothing is uploaded
 * except the contact sheet when the AI style request runs.
 */
export async function analyzeReferenceVideo(
  file: File,
  signal: AbortSignal,
  onProgress: ReferenceProgress,
): Promise<ReferenceAnalysis> {
  if (!looksLikeVideo(file)) {
    throw new Error('Choose an MP4, MOV or WebM reference video.')
  }

  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  const url = URL.createObjectURL(file)

  try {
    onProgress('Reading reference metadata')
    video.src = url
    video.load()
    await waitFor(video, 'loadedmetadata', signal, 15_000)
    const duration = Number.isFinite(video.duration) ? video.duration : 0
    if (!(duration > 0)) throw new Error('The reference video has no readable duration.')
    if (duration > MAX_SECONDS + 0.25) {
      throw new Error('Reference videos can be up to three minutes. Trim this clip and try again.')
    }
    await waitFor(video, 'loadeddata', signal, 15_000)
    const width = video.videoWidth
    const height = video.videoHeight
    if (!(width > 0 && height > 0)) throw new Error('The reference video has no readable frame size.')

    onProgress('Measuring cut frequency · 0%')
    const scan = await scanReferenceCuts(video, signal, (fraction) => {
      onProgress(`Measuring cut frequency · ${Math.round(fraction * 100)}%`)
    })
    if (signal.aborted) throw abortError()

    video.playbackRate = 1
    const scale = Math.min(1, 960 / Math.max(width, height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Canvas is not available in this browser.')

    const frames: ReferenceFrame[] = []
    let red = 0
    let green = 0
    let blue = 0
    let barFrames = 0
    let barTotal = 0

    for (let index = 0; index < FRAME_COUNT; index += 1) {
      if (signal.aborted) throw abortError()
      onProgress(`Sampling frame ${index + 1} / ${FRAME_COUNT}`)
      const time = duration * ((index + 0.5) / FRAME_COUNT)
      await seek(video, time, signal)
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      const pixels = measureFrame(canvas)
      red += pixels.avgRgb[0]
      green += pixels.avgRgb[1]
      blue += pixels.avgRgb[2]
      if (pixels.letterboxPercent >= 1.5) {
        barFrames += 1
        barTotal += pixels.letterboxPercent
      }
      frames.push({ time: Number(time.toFixed(2)), dataUrl: canvas.toDataURL('image/jpeg', 0.78) })
    }

    onProgress('Building the vision contact sheet')
    const contactSheet = await buildContactSheet(frames)
    const avgRgb: [number, number, number] = [
      Math.round(red / FRAME_COUNT),
      Math.round(green / FRAME_COUNT),
      Math.round(blue / FRAME_COUNT),
    ]
    const warmth = (avgRgb[0] - avgRgb[2]) / 255
    const letterbox = barFrames >= FRAME_COUNT / 2

    onProgress('Analysis ready')
    return {
      frames,
      contactSheet,
      stats: {
        duration: Number(duration.toFixed(2)),
        width,
        height,
        aspect: nearestAspect(width, height),
        sourceAspect: `${width} × ${height}`,
        cutCount: scan.cutCount,
        cutsPerMinute: scan.cutsPerMinute,
        avgShotLength: scan.avgShotLength,
        colorTemp: warmth > 0.035 ? 'warm' : warmth < -0.025 ? 'cool' : 'neutral',
        warmth: Number(warmth.toFixed(3)),
        avgRgb,
        letterbox,
        letterboxPercent: letterbox && barFrames > 0 ? Number((barTotal / barFrames).toFixed(1)) : 0,
        sampleFps: 10,
        threshold: scan.threshold,
      },
    }
  } finally {
    video.pause()
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}
