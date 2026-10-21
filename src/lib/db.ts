import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Project } from '@/types/timeline'

/** Metadata kept beside the raw blob so cards can render without decoding media. */
export interface StoredAsset {
  id: string
  projectId: string
  name: string
  mimeType: string
  size: number
  kind: 'video' | 'image' | 'audio'
  createdAt: number
  blobKey: string
  duration?: number
  width?: number
  height?: number
  /** Small JPEG data URL captured at ingest. */
  thumbnail?: string
  /** Pipeline-generated audio, replaced when generation is rerun. */
  derived?: 'speech' | 'speech-cut'
}

/** A stock file fetched once so repeat previews/exports can skip the network. */
export interface StoredStock {
  url: string
  blob: Blob
  mimeType: string
  size: number
  createdAt: number
}

interface StudioDB extends DBSchema {
  projects: {
    key: string
    value: Project
    indexes: { 'by-updated': number }
  }
  assets: {
    key: string
    value: StoredAsset
    indexes: { 'by-project': string }
  }
  blobs: {
    key: string
    value: Blob
  }
  stock: {
    key: string
    value: StoredStock
  }
}

const DB_NAME = 'autoedit-studio'
const DB_VERSION = 2
const STOCK_CACHE_MAX_ENTRY_BYTES = 32 * 1024 * 1024

let database: Promise<IDBPDatabase<StudioDB>> | null = null

function connect(): Promise<IDBPDatabase<StudioDB>> {
  if (!database) {
    database = openDB<StudioDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          const projects = db.createObjectStore('projects', { keyPath: 'id' })
          projects.createIndex('by-updated', 'updatedAt')
          const assets = db.createObjectStore('assets', { keyPath: 'id' })
          assets.createIndex('by-project', 'projectId')
          db.createObjectStore('blobs')
        }
        if (oldVersion < 2) db.createObjectStore('stock')
      },
    }).catch((error: unknown) => {
      database = null
      throw error
    })
  }
  return database
}

export async function listProjects(): Promise<Project[]> {
  const db = await connect()
  const projects = await db.getAllFromIndex('projects', 'by-updated')
  return projects.reverse()
}

export async function getProject(id: string): Promise<Project | null> {
  const db = await connect()
  return (await db.get('projects', id)) ?? null
}

export async function saveProject(project: Project): Promise<void> {
  const db = await connect()
  await db.put('projects', project)
}

export async function deleteProject(id: string): Promise<void> {
  const db = await connect()
  const tx = db.transaction(['projects', 'assets', 'blobs'], 'readwrite')
  const projectStore = tx.objectStore('projects')
  const assetStore = tx.objectStore('assets')
  const blobStore = tx.objectStore('blobs')
  const [project, assets] = await Promise.all([
    projectStore.get(id),
    assetStore.index('by-project').getAll(id),
  ])

  for (const asset of assets) {
    await blobStore.delete(asset.blobKey)
    await assetStore.delete(asset.id)
  }
  for (const exported of project?.exports ?? []) await blobStore.delete(exported.blobKey)
  await projectStore.delete(id)
  await tx.done
}

/** Removes one export from a project and deletes its blob in the same transaction. */
export async function deleteExportRecord(projectId: string, exportId: string): Promise<boolean> {
  const db = await connect()
  const tx = db.transaction(['projects', 'blobs'], 'readwrite')
  const projectStore = tx.objectStore('projects')
  const project = await projectStore.get(projectId)
  const entry = project?.exports.find((item) => item.id === exportId)
  if (!project || !entry) {
    await tx.done
    return false
  }
  await tx.objectStore('blobs').delete(entry.blobKey)
  await projectStore.put({
    ...project,
    exports: project.exports.filter((item) => item.id !== exportId),
  })
  await tx.done
  return true
}

export async function listAssets(projectId: string): Promise<StoredAsset[]> {
  const db = await connect()
  const assets = await db.getAllFromIndex('assets', 'by-project', projectId)
  return assets.sort((left, right) => left.createdAt - right.createdAt)
}

export async function listAllAssets(): Promise<StoredAsset[]> {
  const db = await connect()
  return db.getAll('assets')
}

export async function getAsset(id: string): Promise<StoredAsset | null> {
  const db = await connect()
  return (await db.get('assets', id)) ?? null
}

export async function putAsset(asset: StoredAsset, blob: Blob): Promise<void> {
  const db = await connect()
  const tx = db.transaction(['assets', 'blobs'], 'readwrite')
  await tx.objectStore('assets').put(asset)
  await tx.objectStore('blobs').put(blob, asset.blobKey)
  await tx.done
}

export async function deleteAsset(id: string): Promise<void> {
  const db = await connect()
  const tx = db.transaction(['assets', 'blobs'], 'readwrite')
  const asset = await tx.objectStore('assets').get(id)
  if (asset) await tx.objectStore('blobs').delete(asset.blobKey)
  await tx.objectStore('assets').delete(id)
  await tx.done
}

export async function getBlob(key: string): Promise<Blob | null> {
  const db = await connect()
  return (await db.get('blobs', key)) ?? null
}

export async function putBlob(key: string, blob: Blob): Promise<void> {
  const db = await connect()
  await db.put('blobs', blob, key)
}

export async function deleteBlob(key: string): Promise<void> {
  const db = await connect()
  await db.delete('blobs', key)
}

export async function getStockBlob(url: string): Promise<Blob | null> {
  const db = await connect()
  return (await db.get('stock', url))?.blob ?? null
}

/** Caches one stock file, skipping files too large to be worth persisting. */
export async function putStockBlob(url: string, blob: Blob): Promise<boolean> {
  if (blob.size > STOCK_CACHE_MAX_ENTRY_BYTES) return false
  const db = await connect()
  await db.put(
    'stock',
    { url, blob, mimeType: blob.type, size: blob.size, createdAt: Date.now() },
    url,
  )
  return true
}

export async function stockCacheStats(): Promise<{ count: number; bytes: number }> {
  const db = await connect()
  const entries = await db.getAll('stock')
  return {
    count: entries.length,
    bytes: entries.reduce((total, entry) => total + entry.size, 0),
  }
}

export async function clearStockCache(): Promise<{ count: number; bytes: number }> {
  const db = await connect()
  const tx = db.transaction('stock', 'readwrite')
  const store = tx.objectStore('stock')
  const entries = await store.getAll()
  const stats = {
    count: entries.length,
    bytes: entries.reduce((total, entry) => total + entry.size, 0),
  }
  await store.clear()
  await tx.done
  return stats
}

export async function storageEstimate(): Promise<{ usage: number; quota: number }> {
  if (!navigator.storage?.estimate) return { usage: 0, quota: 0 }
  try {
    const estimate = await navigator.storage.estimate()
    return { usage: estimate.usage ?? 0, quota: estimate.quota ?? 0 }
  } catch {
    return { usage: 0, quota: 0 }
  }
}

/** Asks the browser not to evict footage under storage pressure. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}

export function storageErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'QuotaExceededError') {
      return 'This browser is out of storage space. Delete a project or clear site data to make room.'
    }
    if (error.name === 'SecurityError' || error.name === 'InvalidStateError') {
      return 'Local storage is blocked in this browser mode. Disable private browsing or allow site data.'
    }
  }
  if (error instanceof Error && error.message) return error.message
  return 'Browser storage is unavailable. Reload the page and try again.'
}
