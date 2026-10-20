import type { AssetRef } from '@/types/timeline'
import { getBlob } from '@/lib/db'

/** IndexedDB first, then the public/stock URL. */
export async function resolveAssetBlob(asset: AssetRef): Promise<Blob | null> {
  if (asset.blobKey) {
    const stored = await getBlob(asset.blobKey).catch(() => null)
    if (stored) return stored
  }
  if (!asset.url) return null
  const response = await fetch(asset.url)
  if (!response.ok) throw new Error(`Could not load media (${response.status})`)
  return response.blob()
}

/** ExportSource only needs local blobs; URL assets are opened by MediaBunny itself. */
export async function loadLocalBlob(asset: AssetRef): Promise<Blob | null> {
  if (!asset.blobKey) return null
  return getBlob(asset.blobKey).catch(() => null)
}
