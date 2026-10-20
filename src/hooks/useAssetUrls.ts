import { useEffect, useState } from 'react'
import type { Project } from '@/types/timeline'
import { getBlob } from '@/lib/db'

export interface AssetUrls {
  urls: Record<string, string>
}

/**
 * Resolves local IndexedDB blobs and remote stock URLs into playable sources.
 * Object URLs are revoked when the project's asset list changes or unmounts.
 */
export function useAssetUrls(project: Project | null): AssetUrls {
  const [urls, setUrls] = useState<Record<string, string>>({})
  const assets = project?.assets

  useEffect(() => {
    if (!assets) return
    let alive = true
    const created: string[] = []

    const load = async () => {
      const next: Record<string, string> = {}
      await Promise.all(
        assets.map(async (asset) => {
          if (asset.url) {
            next[asset.id] = asset.url
            return
          }
          if (!asset.blobKey) return
          const blob = await getBlob(asset.blobKey).catch(() => null)
          if (!blob || !alive) return
          const url = URL.createObjectURL(blob)
          created.push(url)
          next[asset.id] = url
        }),
      )
      if (alive) setUrls(next)
    }

    void load()
    return () => {
      alive = false
      for (const url of created) URL.revokeObjectURL(url)
    }
  }, [assets])

  return { urls }
}
