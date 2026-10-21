export interface CutScan {
  cutCount: number
  cutsPerMinute: number
  avgShotLength: number
  threshold: number
  meanDiff: number
}

interface Diff {
  time: number
  value: number
}

type VideoFrameCallback = (now: number, metadata: { mediaTime: number }) => void

function abortError(): Error {
  const error = new Error('Reference analysis was cancelled.')
  error.name = 'AbortError'
  return error
}

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((left, right) => left - right)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
    : (sorted[middle] ?? 0)
}

function meanAbsoluteDifference(
  current: Uint8ClampedArray,
  previous: Uint8ClampedArray,
): number {
  let total = 0
  for (let index = 0; index < current.length; index += 16) {
    total += Math.abs((current[index] ?? 0) - (previous[index] ?? 0))
  }
  return total / Math.max(1, current.length / 16) / 255
}

function countCuts(diffs: Diff[]): { count: number; threshold: number; meanDiff: number } {
  if (diffs.length < 3) return { count: 0, threshold: 0, meanDiff: 0 }
  const values = diffs.map((entry) => entry.value)
  const center = median(values)
  const mad = median(values.map((value) => Math.abs(value - center)))
  const threshold = Math.max(0.034, center + Math.max(0.03, mad * 5))
  let count = 0
  let last = -10
  for (const diff of diffs) {
    if (diff.time < 0.15 || diff.value < threshold) continue
    if (diff.time - last < 0.45) continue
    count += 1
    last = diff.time
  }
  const meanDiff = values.reduce((sum, value) => sum + value, 0) / values.length
  return { count, threshold, meanDiff }
}

/**
 * Samples a reference video on a 10 fps source-time grid while playing at 3×.
 * Mean absolute luminance/colour differences become a robust cut threshold.
 */
export async function scanReferenceCuts(
  video: HTMLVideoElement,
  signal: AbortSignal,
  onProgress: (fraction: number) => void,
): Promise<CutScan> {
  const duration = Number.isFinite(video.duration) ? video.duration : 0
  if (!(duration > 0)) return { cutCount: 0, cutsPerMinute: 0, avgShotLength: 0, threshold: 0, meanDiff: 0 }

  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 72
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas analysis is not available in this browser.')

  video.pause()
  video.playbackRate = 3
  try {
    video.currentTime = 0
  } catch {
    // Some browsers refuse an immediate seek before metadata; playback still works.
  }

  const diffs: Diff[] = []
  let previous: Uint8ClampedArray | null = null
  let lastBucket = -1
  let lastReport = 0
  let settled = false

  return await new Promise<CutScan>((resolve, reject) => {
    const finish = (error?: Error) => {
      if (settled) return
      settled = true
      video.pause()
      video.removeEventListener('ended', onEnded)
      video.removeEventListener('error', onError)
      signal.removeEventListener('abort', onAbort)
      if (handle !== null) video.cancelVideoFrameCallback(handle)
      if (error) {
        reject(error)
        return
      }
      onProgress(1)
      const result = countCuts(diffs)
      const avgShotLength = duration / Math.max(1, result.count + 1)
      resolve({
        cutCount: result.count,
        cutsPerMinute: Number(((result.count / duration) * 60).toFixed(1)),
        avgShotLength: Number(avgShotLength.toFixed(2)),
        threshold: Number(result.threshold.toFixed(4)),
        meanDiff: Number(result.meanDiff.toFixed(4)),
      })
    }

    const onEnded = () => finish()
    const onError = () => finish(new Error('The browser could not decode this reference video.'))
    const onAbort = () => finish(abortError())
    let handle: number | null = null

    const capture = (mediaTime: number) => {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      if (previous) {
        diffs.push({ time: mediaTime, value: meanAbsoluteDifference(frame, previous) })
      }
      previous = new Uint8ClampedArray(frame)
    }

    const onFrame: VideoFrameCallback = (_now, metadata) => {
      if (settled) return
      const bucket = Math.floor(metadata.mediaTime * 10 + 0.001)
      if (bucket > lastBucket) {
        lastBucket = bucket
        capture(metadata.mediaTime)
        if (metadata.mediaTime - lastReport > 0.35) {
          lastReport = metadata.mediaTime
          onProgress(Math.min(0.99, metadata.mediaTime / duration))
        }
      }
      if (!settled) handle = video.requestVideoFrameCallback(onFrame)
    }

    video.addEventListener('ended', onEnded)
    video.addEventListener('error', onError)
    signal.addEventListener('abort', onAbort, { once: true })

    if (signal.aborted) {
      finish(abortError())
      return
    }
    if (typeof video.requestVideoFrameCallback === 'function') {
      handle = video.requestVideoFrameCallback(onFrame)
      void video.play().catch(() => finish(new Error('The browser blocked reference playback. Try another file.')))
    } else {
      // Older browsers: sample with a timer and accept a lower effective rate.
      const timer = window.setInterval(() => {
        if (settled) {
          window.clearInterval(timer)
          return
        }
        const time = video.currentTime
        const bucket = Math.floor(time * 10)
        if (bucket > lastBucket) {
          lastBucket = bucket
          capture(time)
          onProgress(Math.min(0.99, time / duration))
        }
      }, 50)
      void video.play().catch(() => {
        window.clearInterval(timer)
        finish(new Error('The browser blocked reference playback. Try another file.'))
      })
    }
  })
}
