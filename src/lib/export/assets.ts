import type { AssetRef } from '@/types/timeline'
import { getBlob, getStockBlob, putStockBlob } from '@/lib/db'

/** IndexedDB first, then the cached stock copy, then the public/stock URL. */
export async function resolveAssetBlob(asset: AssetRef): Promise<Blob | null> {
  if (asset.blobKey) {
    const stored = await getBlob(asset.blobKey).catch(() => null)
    if (stored) return stored
  }
  if (!asset.url) return null

  if (asset.origin === 'stock') {
    const cached = await getStockBlob(asset.url).catch(() => null)
    if (cached) return cached
  }

  const response = await fetch(asset.url)
  if (!response.ok) throw new Error(`Could not load media (${response.status})`)
  const blob = await response.blob()
  if (asset.origin === 'stock') {
    await putStockBlob(asset.url, blob).catch(() => false)
  }
  return blob
}

/**
 * ExportSource only needs local files and small stock images. Stock video keeps
 * streaming through MediaBunny's UrlSource instead of filling the cache.
 */
export async function loadSourceBlob(asset: AssetRef): Promise<Blob | null> {
  if (asset.blobKey) return getBlob(asset.blobKey).catch(() => null)
  if (asset.origin !== 'stock' || asset.kind !== 'image' || !asset.url) return null
  return resolveAssetBlob(asset).catch(() => null)
}
