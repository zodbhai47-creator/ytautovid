import type { Project, Word } from '@/types/timeline'
import type { AudioData, CutSegment, CutsData, TranscriptData } from '@/types/generation'
import type { StoredAsset } from '@/lib/db'
import { getBlob } from '@/lib/db'
import { cutAudioWav, decodeAudio } from '@/lib/audio/wav'
import { replaceDerivedAsset } from '@/lib/pipeline/assets'
import { FILLER_WORDS, type StyleConfig } from '@/lib/styleConfig'

const PAD_SECONDS = 0.1
const MIN_SEGMENT = 0.35

function normaliseWord(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9'-]/g, '')
}

function filler(text: string): boolean {
  return FILLER_WORDS.has(normaliseWord(text))
}

function buildSegments(
  words: Word[],
  fillers: Word[],
  silenceCut: number,
  duration: number,
): CutSegment[] {
  const raw: CutSegment[] = []
  let cursor: CutSegment | null = null

  for (const word of words) {
    if (fillers.length > 0 && filler(word.text)) {
      if (cursor) raw.push(cursor)
      cursor = null
      continue
    }
    if (!cursor) {
      cursor = { start: word.start, end: word.end }
      continue
    }
    if (word.start - cursor.end > silenceCut) {
      raw.push(cursor)
      cursor = { start: word.start, end: word.end }
    } else {
      cursor.end = Math.max(cursor.end, word.end)
    }
  }
  if (cursor) raw.push(cursor)

  // Padding may touch silence, but never eat back into a removed filler.
  const padded = raw.map((segment) => {
    let start = Math.max(0, segment.start - PAD_SECONDS)
    let end = Math.min(duration, segment.end + PAD_SECONDS)
    for (const removed of fillers) {
      if (removed.end <= segment.start && removed.end > start) start = removed.end
      if (removed.start >= segment.end && removed.start < end) end = removed.start
    }
    return { start, end }
  })

  const merged: CutSegment[] = []
  for (const segment of padded) {
    const last = merged[merged.length - 1]
    if (last && segment.start - last.end < 0.05) last.end = Math.max(last.end, segment.end)
    else merged.push({ ...segment })
  }

  return merged.filter((segment) => segment.end - segment.start >= MIN_SEGMENT)
}

function mapWords(words: Word[], segments: CutSegment[]): Word[] {
  const mapped: Word[] = []
  let offset = 0

  for (const segment of segments) {
    const length = segment.end - segment.start
    for (const word of words) {
      const middle = (word.start + word.end) / 2
      if (middle < segment.start || middle > segment.end) continue
      const start = Math.min(length, Math.max(0, word.start - segment.start))
      const end = Math.min(length, Math.max(start, word.end - segment.start))
      mapped.push({ ...word, start: offset + start, end: offset + end })
    }
    offset += length
  }

  return mapped.sort((left, right) => left.start - right.start)
}

/**
 * Voiceover mode deliberately keeps the full voice track: the narration is the
 * timing master, so no filler/silence edit list is built. The passthrough step
 * still records the same cut data shape so preview and assembly stay simple.
 */
export function passthroughCuts(
  project: Project,
  transcript: TranscriptData,
  audio: AudioData,
): { project: Project; data: CutsData } {
  return {
    project: { ...project, updatedAt: Date.now() },
    data: {
      segments: [{ start: 0, end: audio.duration }],
      words: transcript.words,
      duration: audio.duration,
      originalDuration: audio.duration,
      removed: 0,
      fillerCount: 0,
      cutAssetId: audio.assetId,
      skipped: true,
    },
  }
}

/** Builds the silence/filler cut list and stores the tightened voice track. */
export async function buildCuts(
  project: Project,
  assets: StoredAsset[],
  transcript: TranscriptData,
  audio: AudioData,
  style: StyleConfig,
  onProgress: (label: string) => void,
): Promise<{ project: Project; data: CutsData }> {
  onProgress('Removing silences and filler words')
  const fillers = style.pacing.removeFillers
    ? transcript.words.filter((word) => filler(word.text))
    : []
  const fillerCount = fillers.length
  const kept = style.pacing.removeFillers
    ? transcript.words.filter((word) => !filler(word.text))
    : transcript.words

  const silenceCut = project.mode === 'voiceover' ? Number.POSITIVE_INFINITY : style.pacing.silenceCut
  const segments: CutSegment[] = buildSegments(
    transcript.words,
    fillers,
    silenceCut,
    audio.duration,
  )

  if (segments.length === 0) throw new Error('Every spoken word was filtered out. Turn off filler removal and retry.')

  const words = mapWords(kept, segments)

  onProgress('Writing the cut voice track')
  const source = assets.find((asset) => asset.id === audio.assetId)
  if (!source?.blobKey) throw new Error('The extracted voice track is missing.')
  const blob = await getBlob(source.blobKey)
  if (!blob) throw new Error('The extracted voice track was evicted from browser storage.')

  const decoded = await decodeAudio(blob)
  const cut = cutAudioWav(decoded, segments)
  const duration = segments.reduce((sum, segment) => sum + (segment.end - segment.start), 0)
  const replaced = await replaceDerivedAsset({
    project,
    derived: 'speech-cut',
    name: `${project.name} — voice cut.wav`,
    blob: cut,
    duration,
  })

  onProgress(`Cut list ready · ${segments.length} keep spans`)

  return {
    project: replaced.project,
    data: {
      segments,
      words,
      duration,
      originalDuration: audio.duration,
      removed: Math.max(0, audio.duration - duration),
      fillerCount,
      cutAssetId: replaced.assetId,
    },
  }
}
