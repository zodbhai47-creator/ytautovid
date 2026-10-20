const TARGET_RATE = 16_000

function audioContext(): AudioContext {
  return new AudioContext()
}

export async function decodeAudio(blob: Blob): Promise<AudioBuffer> {
  const context = audioContext()
  try {
    const data = await blob.arrayBuffer()
    return await context.decodeAudioData(data)
  } catch {
    throw new Error(
      'Chrome could not decode this audio track. Use a video with AAC/PCM audio or upload a WAV voiceover.',
    )
  } finally {
    void context.close().catch(() => undefined)
  }
}

/** Downmixes to mono and resamples to 16 kHz with the browser's own resampler. */
export async function resampleMono(buffer: AudioBuffer): Promise<AudioBuffer> {
  const length = Math.max(1, Math.ceil(buffer.duration * TARGET_RATE))
  const offline = new OfflineAudioContext(1, length, TARGET_RATE)
  const source = offline.createBufferSource()
  source.buffer = buffer
  source.connect(offline.destination)
  source.start(0)
  return offline.startRendering()
}

export function monoPcm16(buffer: AudioBuffer): Blob {
  return encodeWav(buffer.getChannelData(0), buffer.sampleRate)
}

export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const dataBytes = samples.length * 2
  const buffer = new ArrayBuffer(44 + dataBytes)
  const view = new DataView(buffer)

  const writeText = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index += 1) {
      view.setUint8(offset + index, text.charCodeAt(index))
    }
  }

  writeText(0, 'RIFF')
  view.setUint32(4, 36 + dataBytes, true)
  writeText(8, 'WAVE')
  writeText(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeText(36, 'data')
  view.setUint32(40, dataBytes, true)

  let offset = 44
  for (let index = 0; index < samples.length; index += 1) {
    const value = Math.max(-1, Math.min(1, samples[index] ?? 0))
    view.setInt16(offset, value < 0 ? value * 0x8000 : value * 0x7fff, true)
    offset += 2
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

/** Copies the kept spans out of a mono buffer and returns a cut WAV. */
export function cutAudioWav(
  buffer: AudioBuffer,
  segments: { start: number; end: number }[],
): Blob {
  const source = buffer.getChannelData(0)
  const rate = buffer.sampleRate
  const spans = segments.map((segment) => {
    const start = Math.max(0, Math.floor(segment.start * rate))
    const end = Math.min(source.length, Math.ceil(segment.end * rate))
    return { start, end: Math.max(start, end) }
  })
  const total = spans.reduce((sum, span) => sum + (span.end - span.start), 0)
  const output = new Float32Array(Math.max(1, total))
  let cursor = 0
  for (const span of spans) {
    output.set(source.subarray(span.start, span.end), cursor)
    cursor += span.end - span.start
  }
  return encodeWav(output, rate)
}
