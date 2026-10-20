import { useEffect, useMemo, useState } from 'react'
import type { AssetRef, Project } from '@/types/timeline'
import { resolveAssetBlob } from '@/lib/export/assets'
import { listAssets, type StoredAsset } from '@/lib/db'
import { useAssetUrls } from '@/hooks/useAssetUrls'

const peakCache = new Map<string, number[] | null>()

function assetSignature(assets: AssetRef[] | undefined): string {
  return (assets ?? []).map((asset) => `${asset.id}:${asset.blobKey ?? asset.url ?? ''}`).join('|')
}

async function decodePeaks(asset: AssetRef, bins = 260): Promise<number[] | null> {
  if (peakCache.has(asset.id)) return peakCache.get(asset.id) ?? null
  if (typeof OfflineAudioContext === 'undefined') return null
  try {
    const blob = await resolveAssetBlob(asset)
    if (!blob) return null
    const context = new OfflineAudioContext(1, 1, 11_025)
    const buffer = await context.decodeAudioData(await blob.arrayBuffer())
    const data = buffer.getChannelData(0)
    const block = Math.max(1, Math.floor(data.length / bins))
    const peaks: number[] = []
    for (let index = 0; index < bins; index += 1) {
      let peak = 0
      const start = index * block
      const end = Math.min(data.length, start + block)
      for (let sample = start; sample < end; sample += 1) {
        peak = Math.max(peak, Math.abs(data[sample]!))
      }
      peaks.push(peak)
    }
    const loudest = Math.max(0.001, ...peaks)
    const normalized = peaks.map((peak) => Math.round((peak / loudest) * 100) / 100)
    peakCache.set(asset.id, normalized)
    return normalized
  } catch {
    peakCache.set(asset.id, null)
    return null
  }
}

export interface TimelineMedia {
  urls: Record<string, string>
  stored: Record<string, StoredAsset>
  peaks: Record<string, number[]>
}

/**
 * Loads the media metadata the timeline needs: object URLs, ingest thumbnails
 * and compact waveform peaks. Decoding is cached per asset.
 */
export function useTimelineMedia(project: Project | null): TimelineMedia {
  const { urls } = useAssetUrls(project)
  const [stored, setStored] = useState<Record<string, StoredAsset>>({})
  const [peaks, setPeaks] = useState<Record<string, number[]>>({})
  const assets = project?.assets
  const signature = useMemo(() => assetSignature(assets), [assets])
  const audioSignature = useMemo(
    () => (assets ?? []).filter((asset) => asset.kind === 'audio').map((asset) => `${asset.id}:${asset.blobKey ?? asset.url ?? ''}`).join('|'),
    [assets],
  )

  useEffect(() => {
    if (!project) return
    let alive = true
    void listAssets(project.id)
      .then((list) => {
        if (!alive) return
        setStored(Object.fromEntries(list.map((asset) => [asset.id, asset])))
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [project?.id, signature])

  useEffect(() => {
    if (!assets) return
    let alive = true
    const audio = assets.filter((asset) => asset.kind === 'audio')
    if (audio.length === 0) return
    void (async () => {
      const found: Record<string, number[]> = {}
      for (const asset of audio) {
        const values = await decodePeaks(asset)
        if (values) found[asset.id] = values
      }
      if (alive && Object.keys(found).length > 0) {
        setPeaks((current) => ({ ...current, ...found }))
      }
    })()
    return () => {
      alive = false
    }
  }, [audioSignature, assets])

  return { urls, stored, peaks }
}
