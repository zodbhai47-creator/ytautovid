import type { Project } from '@/types/timeline'
import {
  getBlob,
  listAllAssets,
  listProjects,
  stockCacheStats,
  storageEstimate,
} from '@/lib/db'

export interface LibraryStorage {
  usage: number
  quota: number
  uploads: number
  derived: number
  exports: number
  stock: number
  stockCount: number
  /** Browser bookkeeping, project JSON and other origin data outside the categories above. */
  metadata: number
  /** Serialized export sizes keyed by blob key, including older records without `size`. */
  exportSizes: Record<string, number>
  /** Source media + generated audio + exports for each project. */
  projectSizes: Record<string, number>
}

interface ExportEntry {
  id: string
  blobKey: string
  size?: number
  projectId: string
}

function fallback(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0
}

async function exportSize(entry: ExportEntry): Promise<number> {
  if (fallback(entry.size)) return entry.size ?? 0
  return (await getBlob(entry.blobKey).catch(() => null))?.size ?? 0
}

/** Reads the real IndexedDB records and browser quota estimate in one pass. */
export async function libraryStorage(knownProjects?: Project[]): Promise<LibraryStorage> {
  const [projects, assets, stock, estimate] = await Promise.all([
    knownProjects ?? listProjects(),
    listAllAssets(),
    stockCacheStats(),
    storageEstimate(),
  ])

  const entries: ExportEntry[] = projects.flatMap((project: Project) =>
    project.exports.map((entry) => ({
      id: entry.id,
      blobKey: entry.blobKey,
      size: entry.size,
      projectId: project.id,
    })),
  )
  const exportBytes = await Promise.all(entries.map((entry) => exportSize(entry)))
  const exportSizes: Record<string, number> = {}
  const exportsByProject = new Map<string, number>()
  entries.forEach((entry, index) => {
    const size = exportBytes[index] ?? 0
    exportSizes[entry.blobKey] = size
    exportsByProject.set(entry.projectId, (exportsByProject.get(entry.projectId) ?? 0) + size)
  })

  const assetsByProject = new Map<string, number>()
  let uploads = 0
  let derived = 0
  for (const asset of assets) {
    const size = fallback(asset.size)
    if (asset.derived) derived += size
    else uploads += size
    assetsByProject.set(asset.projectId, (assetsByProject.get(asset.projectId) ?? 0) + size)
  }

  const exportTotal = exportBytes.reduce((total, size) => total + size, 0)
  const projectSizes: Record<string, number> = {}
  for (const project of projects) {
    projectSizes[project.id] =
      (assetsByProject.get(project.id) ?? 0) + (exportsByProject.get(project.id) ?? 0)
  }

  const appTotal = uploads + derived + exportTotal + stock.bytes
  const usage = estimate.usage || appTotal
  return {
    usage,
    quota: estimate.quota,
    uploads,
    derived,
    exports: exportTotal,
    stock: stock.bytes,
    stockCount: stock.count,
    metadata: Math.max(0, usage - appTotal),
    exportSizes,
    projectSizes,
  }
}
