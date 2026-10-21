import type { Project } from '@/types/timeline'
import {
  sortExports,
  type ExportFilter,
  type LibraryExport,
  type LibrarySort,
} from '@/lib/libraryExports'

export type LibraryScope = 'projects' | 'exports'
export type ProjectFilter = 'all' | 'ready' | 'draft' | 'error'

export const PROJECT_FILTERS: { id: ProjectFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'ready', label: 'Ready' },
  { id: 'draft', label: 'Drafts' },
  { id: 'error', label: 'Needs attention' },
]

export const EXPORT_FILTERS: { id: ExportFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'mp4', label: 'MP4' },
  { id: 'webm', label: 'WebM' },
]

export function projectCounts(projects: Project[]): Record<ProjectFilter, number> {
  return {
    all: projects.length,
    ready: projects.filter((project) => project.status === 'ready').length,
    draft: projects.filter((project) => project.status === 'draft').length,
    error: projects.filter((project) => project.status === 'error').length,
  }
}

export function exportCounts(exports: LibraryExport[]): Record<ExportFilter, number> {
  return {
    all: exports.length,
    mp4: exports.filter((item) => item.format === 'mp4').length,
    webm: exports.filter((item) => item.format === 'webm').length,
  }
}

export function filterProjects(
  projects: Project[],
  query: string,
  filter: ProjectFilter,
  sort: LibrarySort,
  sizes: Record<string, number>,
): Project[] {
  const needle = query.trim().toLowerCase()
  const matches = projects.filter(
    (project) =>
      (filter === 'all' || project.status === filter) &&
      (!needle || project.name.toLowerCase().includes(needle)),
  )
  if (sort === 'oldest') return matches.sort((a, b) => a.updatedAt - b.updatedAt)
  if (sort === 'largest') return matches.sort((a, b) => (sizes[b.id] ?? 0) - (sizes[a.id] ?? 0))
  if (sort === 'name') return matches.sort((a, b) => a.name.localeCompare(b.name))
  return matches.sort((a, b) => b.updatedAt - a.updatedAt)
}

export function filterExports(
  exports: LibraryExport[],
  query: string,
  filter: ExportFilter,
  sort: LibrarySort,
): LibraryExport[] {
  const needle = query.trim().toLowerCase()
  const matches = exports.filter(
    (item) =>
      (filter === 'all' || item.format === filter) &&
      (!needle || item.projectName.toLowerCase().includes(needle)),
  )
  return sortExports(matches, sort)
}
