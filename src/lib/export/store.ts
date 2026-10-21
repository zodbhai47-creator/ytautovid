import { nanoid } from 'nanoid'
import type { Project } from '@/types/timeline'
import { deleteBlob, deleteExportRecord, putBlob, saveProject } from '@/lib/db'
import type { ExportFormat } from '@/lib/export/options'

const MAX_EXPORTS = 8

/** Stores the encoded file in IndexedDB and records it on the project. */
export async function persistExport(
  project: Project,
  format: ExportFormat,
  blob: Blob,
): Promise<Project> {
  const blobKey = `export-${nanoid(10)}`
  await putBlob(blobKey, blob)
  const entry = {
    id: `export-${nanoid(8)}`,
    createdAt: Date.now(),
    blobKey,
    format,
    size: blob.size,
  }
  const kept = [entry, ...project.exports].slice(0, MAX_EXPORTS)
  const removed = project.exports.slice(MAX_EXPORTS - 1)
  const next: Project = {
    ...project,
    exports: kept,
    updatedAt: Date.now(),
  }
  try {
    await saveProject(next)
  } catch (error) {
    await deleteBlob(blobKey).catch(() => undefined)
    throw error
  }
  for (const old of removed) await deleteBlob(old.blobKey).catch(() => undefined)
  return next
}

/** Deletes one saved export without touching the project's timeline or source media. */
export async function deleteExport(projectId: string, exportId: string): Promise<boolean> {
  return deleteExportRecord(projectId, exportId)
}
