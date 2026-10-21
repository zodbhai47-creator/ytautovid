import type { Project } from '@/types/timeline'

export interface LibraryExport {
  id: string
  projectId: string
  projectName: string
  createdAt: number
  format: 'mp4' | 'webm'
  blobKey: string
  size: number
}

export type ExportFilter = 'all' | 'mp4' | 'webm'
export type LibrarySort = 'newest' | 'oldest' | 'name' | 'largest'

/** Flattens saved exports while preserving their owning project for download/delete. */
export function collectExports(
  projects: Project[],
  exportSizes: Record<string, number> = {},
): LibraryExport[] {
  return projects.flatMap((project) =>
    project.exports.map((entry) => ({
      id: entry.id,
      projectId: project.id,
      projectName: project.name,
      createdAt: entry.createdAt,
      format: entry.format,
      blobKey: entry.blobKey,
      size: exportSizes[entry.blobKey] ?? entry.size ?? 0,
    })),
  )
}

export function sortExports(items: LibraryExport[], sort: LibrarySort): LibraryExport[] {
  const list = [...items]
  if (sort === 'oldest') return list.sort((left, right) => left.createdAt - right.createdAt)
  if (sort === 'largest') return list.sort((left, right) => right.size - left.size)
  if (sort === 'name') {
    return list.sort(
      (left, right) =>
        left.projectName.localeCompare(right.projectName) ||
        right.createdAt - left.createdAt,
    )
  }
  return list.sort((left, right) => right.createdAt - left.createdAt)
}
