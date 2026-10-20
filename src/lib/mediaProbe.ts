import { IngestError } from '@/lib/ingestError'

export interface VideoProbe {
  duration: number
  width: number
  height: number
  thumbnail?: string
}

function waitForMedia(
  element: HTMLMediaElement,
  event: 'loadeddata' | 'loadedmetadata' | 'seeked',
  label: string,
  timeoutMs = 15_000,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      finish()
      reject(new IngestError(`Reading "${label}" timed out. Try a shorter clip or an MP4/WebM file.`))
    }, timeoutMs)

    function finish() {
      window.clearTimeout(timer)
      element.removeEventListener(event, onReady)
      element.removeEventListener('error', onError)
    }

    function onReady() {
      finish()
      resolve()
    }

    function onError() {
      finish()
      reject(new IngestError(`Chrome could not read "${label}". Try an MP4 (H.264) or WebM file.`))
    }

    element.addEventListener(event, onReady, { once: true })
    element.addEventListener('error', onError, { once: true })
  })
}

function captureThumbnail(video: HTMLVideoElement, width: number, height: number): string | undefined {
  try {
    if (width <= 0 || height <= 0) return undefined
    const scale = Math.min(1, 480 / width)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const context = canvas.getContext('2d')
    if (!context) return undefined
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.72)
  } catch {
    return undefined
  }
}

async function seekToFrame(video: HTMLVideoElement, duration: number): Promise<void> {
  const target = Math.min(0.5, Math.max(0, duration * 0.1))
  if (!(target > 0)) return
  try {
    video.currentTime = target
    await waitForMedia(video, 'seeked', 'thumbnail frame', 5_000)
  } catch {
    // Keep whatever frame is already decoded; a first-frame thumbnail is better than none.
  }
}

export async function probeVideo(file: File): Promise<VideoProbe> {
  const element = document.createElement('video')
  element.muted = true
  element.playsInline = true
  element.preload = 'auto'
  const url = URL.createObjectURL(file)

  try {
    element.src = url
    element.load()
    await waitForMedia(element, 'loadeddata', file.name)
    const width = element.videoWidth
    const height = element.videoHeight
    const duration = Number.isFinite(element.duration) ? element.duration : 0
    await seekToFrame(element, duration)
    return { duration, width, height, thumbnail: captureThumbnail(element, width, height) }
  } finally {
    element.removeAttribute('src')
    element.load()
    URL.revokeObjectURL(url)
  }
}

export async function probeAudio(file: File): Promise<{ duration: number }> {
  const element = document.createElement('audio')
  element.preload = 'metadata'
  const url = URL.createObjectURL(file)

  try {
    element.src = url
    element.load()
    await waitForMedia(element, 'loadedmetadata', file.name)
    return { duration: Number.isFinite(element.duration) ? element.duration : 0 }
  } finally {
    element.removeAttribute('src')
    element.load()
    URL.revokeObjectURL(url)
  }
}
