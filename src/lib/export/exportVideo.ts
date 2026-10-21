import {
  AudioBufferSource as MediaAudioSource,
  BufferTarget,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  Quality,
  WebMOutputFormat,
  canEncodeAudio,
  canEncodeVideo,
  type AudioCodec,
  type VideoCodec,
} from 'mediabunny'
import type { Project, Timeline } from '@/types/timeline'
import { ExportSource } from '@/lib/hm/exportSource'
import { renderFrame } from '@/lib/hm/renderFrame'
import { loadSourceBlob } from '@/lib/export/assets'
import { mixTimelineAudio } from '@/lib/export/audioMix'
import type { ExportSettings } from '@/lib/export/options'

export type ExportPhase = 'preparing' | 'audio' | 'rendering' | 'finalizing'

export interface ExportProgress {
  phase: ExportPhase
  ratio: number
  label: string
}

export interface ExportResult {
  blob: Blob
  format: 'mp4' | 'webm'
  duration: number
  width: number
  height: number
  frames: number
  warnings: string[]
}

export interface RunExportOptions {
  project: Project
  timeline: Timeline
  settings: ExportSettings
  signal?: AbortSignal
  onProgress?: (progress: ExportProgress) => void
}

interface CodecPair {
  video: VideoCodec
  audio: AudioCodec
}

function checkAbort(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException('Export cancelled.', 'AbortError')
}

async function chooseCodecs(timeline: Timeline, settings: ExportSettings): Promise<CodecPair> {
  const quality = new Quality({ bitrate: settings.bitrateMbps * 1_000_000, bitrateMode: 'variable' })
  const audioQuality = new Quality({ bitrate: settings.audioBitrateKbps * 1000 })
  const videoOptions = {
    width: timeline.width,
    height: timeline.height,
    frameRate: timeline.fps,
    quality,
  }
  const audioOptions = {
    numberOfChannels: 2,
    sampleRate: 48_000,
    quality: audioQuality,
  }

  if (settings.format === 'mp4') {
    if (!(await canEncodeVideo('avc', videoOptions))) {
      throw new Error('This browser cannot encode H.264 MP4. Try WebM instead.')
    }
    if (!(await canEncodeAudio('aac', audioOptions))) {
      throw new Error('This browser cannot encode AAC audio for MP4. Try WebM instead.')
    }
    return { video: 'avc', audio: 'aac' }
  }

  const video = (await Promise.all(
    (['vp9', 'vp8', 'av1'] as VideoCodec[]).map(async (codec) => ({
      codec,
      ok: await canEncodeVideo(codec, videoOptions),
    })),
  )).find((entry) => entry.ok)?.codec
  if (!video) throw new Error('This browser cannot encode WebM video.')

  const audio = (await Promise.all(
    (['opus', 'vorbis'] as AudioCodec[]).map(async (codec) => ({
      codec,
      ok: await canEncodeAudio(codec, audioOptions),
    })),
  )).find((entry) => entry.ok)?.codec
  if (!audio) throw new Error('This browser cannot encode WebM audio.')
  return { video, audio }
}

async function loadFonts(timeline: Timeline): Promise<void> {
  if (!('fonts' in document)) return
  await document.fonts.ready.catch(() => undefined)
  const weights = [500, 600, 700, 800, 900]
  await Promise.all([
    ...weights.map((weight) => document.fonts.load(`${weight} 32px Montserrat`, 'AutoEdit 0123')),
    document.fonts.load(`800 ${timeline.captions.style.size}px Montserrat`, 'AutoEdit 0123'),
    document.fonts.load('400 14px "JetBrains Mono"', '00:00'),
    document.fonts.load('500 14px "JetBrains Mono"', '00:00'),
  ]).catch(() => undefined)
}

/** Encodes the exact renderFrame output with MediaBunny and a mixed audio bed. */
export async function runVideoExport(options: RunExportOptions): Promise<ExportResult> {
  const { project, timeline, settings, signal } = options
  const emit = (phase: ExportPhase, ratio: number, label: string) =>
    options.onProgress?.({ phase, ratio: Math.max(0, Math.min(1, ratio)), label })

  checkAbort(signal)
  emit('preparing', 0.01, 'Checking browser encoders')
  const codecs = await chooseCodecs(timeline, settings)
  checkAbort(signal)

  emit('audio', 0.03, 'Mixing voice, music and SFX')
  let mix: { buffer: AudioBuffer | null; warnings: string[] } = { buffer: null, warnings: [] }
  try {
    mix = await mixTimelineAudio(timeline, project.assets)
  } catch (error) {
    mix.warnings.push(
      `Audio mixdown failed: ${error instanceof Error ? error.message : String(error)}`,
    )
  }
  checkAbort(signal)
  emit('preparing', 0.07, 'Loading fonts and media')
  await loadFonts(timeline)

  const assets = project.assets
  const source = new ExportSource({ assets, loadBlob: loadSourceBlob })
  const canvas = document.createElement('canvas')
  canvas.width = timeline.width
  canvas.height = timeline.height
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) {
    source.destroy()
    throw new Error('Could not create the export canvas.')
  }

  const format = settings.format === 'mp4'
    ? new Mp4OutputFormat({ fastStart: 'in-memory' })
    : new WebMOutputFormat()
  const target = new BufferTarget()
  const output = new Output({ format, target })
  const videoSource = new CanvasSource(canvas, {
    codec: codecs.video,
    quality: new Quality({ bitrate: settings.bitrateMbps * 1_000_000, bitrateMode: 'variable' }),
    keyFrameInterval: 2,
  })
  output.addVideoTrack(videoSource)
  const audioSource = mix.buffer
    ? new MediaAudioSource({
        codec: codecs.audio,
        quality: new Quality({ bitrate: settings.audioBitrateKbps * 1000 }),
      })
    : null
  if (audioSource) output.addAudioTrack(audioSource)

  let started = false
  try {
    await output.start()
    started = true
    const fps = timeline.fps
    const frames = Math.max(1, Math.ceil(timeline.duration * fps))
    for (let index = 0; index < frames; index += 1) {
      checkAbort(signal)
      const time = Math.min(timeline.duration - 0.0001, index / fps)
      await source.warmTimelineFrame(timeline, time, 0.35)
      renderFrame(ctx, timeline, time, source)
      await videoSource.add(time, 1 / fps)
      if (index % 3 === 0 || index === frames - 1) {
        const ratio = 0.09 + (index / frames) * 0.84
        emit('rendering', ratio, `Rendering frame ${index + 1} of ${frames}`)
      }
    }

    if (audioSource && mix.buffer) {
      checkAbort(signal)
      emit('finalizing', 0.95, 'Encoding the audio mix')
      await audioSource.add(mix.buffer)
    }
    checkAbort(signal)
    emit('finalizing', 0.98, 'Finalizing the file')
    await output.finalize()
    checkAbort(signal)
    if (!target.buffer) throw new Error('The encoder returned an empty file.')
    const blob = new Blob([target.buffer], { type: format.mimeType })
    const warnings = [...new Set([
      ...mix.warnings,
      ...source.failureEntries().map((entry) => `Media ${entry.assetId}: ${entry.message}`),
    ])]
    emit('finalizing', 1, 'Export complete')
    return {
      blob,
      format: settings.format,
      duration: timeline.duration,
      width: timeline.width,
      height: timeline.height,
      frames,
      warnings,
    }
  } catch (error) {
    if (started) await output.cancel().catch(() => undefined)
    throw error
  } finally {
    source.destroy()
  }
}
