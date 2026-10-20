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
}

const DB_NAME = 'autoedit-studio'
const DB_VERSION = 1

let database: Promise<IDBPDatabase<StudioDB>> | null = null

function connect(): Promise<IDBPDatabase<StudioDB>> {
  if (!database) {
    database = openDB<StudioDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const projects = db.createObjectStore('projects', { keyPath: 'id' })
        projects.createIndex('by-updated', 'updatedAt')
        const assets = db.createObjectStore('assets', { keyPath: 'id' })
        assets.createIndex('by-project', 'projectId')
        db.createObjectStore('blobs')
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

export async function listAssets(projectId: string): Promise<StoredAsset[]> {
  const db = await connect()
  const assets = await db.getAllFromIndex('assets', 'by-project', projectId)
  return assets.sort((left, right) => left.createdAt - right.createdAt)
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
