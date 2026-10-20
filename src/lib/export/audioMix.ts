import type { AssetRef, Timeline } from '@/types/timeline'
import { resolveAssetBlob } from '@/lib/export/assets'

const SAMPLE_RATE = 48_000
const CHANNELS = 2

export interface AudioMixResult {
  buffer: AudioBuffer | null
  warnings: string[]
}

function dbToGain(db: number): number {
  return 10 ** (db / 20)
}

function mergeSpeech(words: Timeline['words'], duration: number): [number, number][] {
  const ranges: [number, number][] = []
  for (const word of [...words].sort((left, right) => left.start - right.start)) {
    const start = Math.max(0, Math.min(duration, word.start))
    const end = Math.max(start, Math.min(duration, word.end))
    const last = ranges[ranges.length - 1]
    if (last && start - last[1] <= 0.35) last[1] = Math.max(last[1], end)
    else ranges.push([start, end])
  }
  return ranges.length > 0 ? ranges : [[0, duration]]
}

function approximateLoudness(buffer: AudioBuffer): number {
  let sum = 0
  let count = 0
  const window = Math.max(1, Math.floor(buffer.sampleRate * 0.4))
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const data = buffer.getChannelData(channel)
    for (let offset = 0; offset < data.length; offset += window) {
      const end = Math.min(data.length, offset + window)
      let energy = 0
      for (let index = offset; index < end; index += 1) energy += data[index]! ** 2
      const rms = Math.sqrt(energy / Math.max(1, end - offset))
      if (rms > 0.0008) {
        sum += rms ** 2
        count += 1
      }
    }
  }
  if (count === 0) return -Infinity
  return 10 * Math.log10(sum / count)
}

function normalize(buffer: AudioBuffer, targetLufs: -14 | -16): AudioBuffer {
  const measured = approximateLoudness(buffer)
  if (!Number.isFinite(measured)) return buffer
  let peak = 0
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const data = buffer.getChannelData(channel)
    for (let index = 0; index < data.length; index += 1) peak = Math.max(peak, Math.abs(data[index]!))
  }
  if (peak <= 0.00001) return buffer
  const loudnessGain = 10 ** ((targetLufs + 0.7 - measured) / 20)
  const headroomGain = 0.891 / peak
  const gain = Math.max(0.25, Math.min(8, loudnessGain, headroomGain))
  if (Math.abs(gain - 1) < 0.015) return buffer
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const data = buffer.getChannelData(channel)
    for (let index = 0; index < data.length; index += 1) data[index] = data[index]! * gain
  }
  return buffer
}

/**
 * Renders voice, music and SFX into one stereo AudioBuffer. Gains, music
 * ducking and the timeline loudness target are applied before encoding.
 */
export async function mixTimelineAudio(
  timeline: Timeline,
  assets: AssetRef[],
): Promise<AudioMixResult> {
  const duration = Math.max(0.1, timeline.duration)
  const warnings: string[] = []
  const byId = new Map(assets.map((asset) => [asset.id, asset]))
  const decoded = new Map<string, AudioBuffer | null>()
  const context = new OfflineAudioContext(CHANNELS, Math.ceil(duration * SAMPLE_RATE), SAMPLE_RATE)

  const load = async (assetId: string): Promise<AudioBuffer | null> => {
    if (decoded.has(assetId)) return decoded.get(assetId) ?? null
    const asset = byId.get(assetId)
    if (!asset) {
      warnings.push(`Audio asset ${assetId} is missing`)
      decoded.set(assetId, null)
      return null
    }
    try {
      const blob = await resolveAssetBlob(asset)
      if (!blob) throw new Error('No stored audio or URL')
      const buffer = await context.decodeAudioData(await blob.arrayBuffer())
      decoded.set(assetId, buffer)
      return buffer
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      warnings.push(`Audio could not be decoded: ${message}`)
      decoded.set(assetId, null)
      return null
    }
  }

  const schedule = (
    buffer: AudioBuffer,
    gain: GainNode,
    at = 0,
  ) => {
    const source = context.createBufferSource()
    source.buffer = buffer
    source.connect(gain)
    source.start(Math.max(0, Math.min(duration, at)))
  }

  let used = false
  const states = timeline.trackState
  const voiceBuffer = states?.voice?.muted ? null : await load(timeline.audio.voice.assetId)
  if (voiceBuffer) {
    const voiceGain = context.createGain()
    voiceGain.gain.value = dbToGain(timeline.audio.voice.gainDb)
    voiceGain.connect(context.destination)
    schedule(voiceBuffer, voiceGain)
    used = true
  }

  if (timeline.audio.music && !states?.music?.muted) {
    const musicBuffer = await load(timeline.audio.music.assetId)
    if (musicBuffer) {
      const music = timeline.audio.music
      const base = dbToGain(music.gainDb)
      const ducked = dbToGain(music.gainDb - music.duck.amountDb)
      const gain = context.createGain()
      gain.gain.setValueAtTime(base, 0)
      const attack = Math.max(0.01, music.duck.attack)
      const release = Math.max(0.01, music.duck.release)
      for (const [start, end] of mergeSpeech(timeline.words, duration)) {
        gain.gain.setValueAtTime(base, Math.max(0, start - attack))
        gain.gain.linearRampToValueAtTime(ducked, Math.max(0.01, start))
        gain.gain.setValueAtTime(ducked, end)
        gain.gain.linearRampToValueAtTime(base, Math.min(duration, end + release))
      }
      gain.connect(context.destination)
      schedule(musicBuffer, gain)
      used = true
    }
  }

  for (const cue of states?.sfx?.muted ? [] : timeline.audio.sfx) {
    if (cue.at >= duration) continue
    const buffer = await load(cue.assetId)
    if (!buffer) continue
    const gain = context.createGain()
    gain.gain.value = dbToGain(cue.gainDb)
    gain.connect(context.destination)
    schedule(buffer, gain, cue.at)
    used = true
  }

  if (!used) return { buffer: null, warnings }

  const mixed = await context.startRendering()
  return { buffer: normalize(mixed, timeline.audio.normalizeLufs), warnings }
}
