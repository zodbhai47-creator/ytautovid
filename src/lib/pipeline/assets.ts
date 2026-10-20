import { nanoid } from 'nanoid'
import type { AssetRef, Project } from '@/types/timeline'
import { deleteAsset, listAssets, putAsset, type StoredAsset } from '@/lib/db'

export interface DerivedAssetInput {
  project: Project
  derived: 'speech' | 'speech-cut'
  name: string
  blob: Blob
  duration: number
}

/** Replaces any previous pipeline-generated audio, so reruns don't leak blobs. */
export async function replaceDerivedAsset(input: DerivedAssetInput): Promise<{ project: Project; assetId: string }> {
  const stored = await listAssets(input.project.id)
  const old = stored.filter((asset) => asset.derived === input.derived)
  for (const asset of old) await deleteAsset(asset.id)
  const oldIds = new Set(old.map((asset) => asset.id))

  const id = nanoid(12)
  const record: StoredAsset = {
    id,
    projectId: input.project.id,
    name: input.name,
    mimeType: 'audio/wav',
    size: input.blob.size,
    kind: 'audio',
    createdAt: Date.now(),
    blobKey: id,
    duration: input.duration,
    derived: input.derived,
  }
  await putAsset(record, input.blob)

  const ref: AssetRef = {
    id,
    kind: 'audio',
    origin: 'bundled',
    blobKey: id,
    duration: input.duration,
  }

  return {
    project: {
      ...input.project,
      assets: [...input.project.assets.filter((asset) => !oldIds.has(asset.id)), ref],
      updatedAt: Date.now(),
    },
    assetId: id,
  }
}
