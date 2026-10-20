import type { Project } from '@/types/timeline'
import type { AudioData } from '@/types/generation'
import type { StoredAsset } from '@/lib/db'
import { getBlob } from '@/lib/db'
import { decodeAudio, monoPcm16, resampleMono } from '@/lib/audio/wav'
import { replaceDerivedAsset } from '@/lib/pipeline/assets'

export function speechSource(project: Project, assets: StoredAsset[]): StoredAsset | null {
  const uploads = assets.filter((asset) => !asset.derived)
  if (project.mode === 'voiceover') {
    const voice = uploads.find((asset) => asset.kind === 'audio')
    if (voice) return voice
  }
  return uploads.find((asset) => asset.kind === 'video') ?? uploads.find((asset) => asset.kind === 'audio') ?? null
}

/** Extracts a mono 16 kHz WAV from the spoken source and stores it locally. */
export async function extractSpeech(
  project: Project,
  assets: StoredAsset[],
  onProgress: (label: string) => void,
): Promise<{ project: Project; data: AudioData }> {
  const source = speechSource(project, assets)
  if (!source) throw new Error('No voice source. Add a video with audio or a voiceover file.')
  if (!source.blobKey) throw new Error('The voice source is missing its local file.')

  onProgress(`Decoding audio · ${source.name}`)
  const blob = await getBlob(source.blobKey)
  if (!blob) throw new Error('The voice file is no longer stored in this browser. Add it again.')

  const decoded = await decodeAudio(blob)
  if (decoded.duration < 0.4) throw new Error('The voice track is shorter than a second.')

  onProgress('Resampling to 16 kHz mono')
  const mono = await resampleMono(decoded)
  const wav = monoPcm16(mono)

  onProgress('Saving the voice track')
  const replaced = await replaceDerivedAsset({
    project,
    derived: 'speech',
    name: `${project.name} — voice.wav`,
    blob: wav,
    duration: mono.duration,
  })

  return {
    project: replaced.project,
    data: {
      assetId: replaced.assetId,
      sourceAssetId: source.id,
      duration: mono.duration,
      sampleRate: mono.sampleRate,
    },
  }
}
