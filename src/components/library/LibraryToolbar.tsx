import { FileVideo, FolderKanban, Search, SlidersHorizontal } from 'lucide-react'
import { Input, Select } from '@/components/ui'
import type { ExportFilter, LibrarySort } from '@/lib/libraryExports'
import {
  EXPORT_FILTERS,
  PROJECT_FILTERS,
  type LibraryScope,
  type ProjectFilter,
} from '@/lib/libraryFilters'
import { cn } from '@/lib/utils'

export interface LibraryToolbarProps {
  scope: LibraryScope
  onScopeChange: (scope: LibraryScope) => void
  query: string
  onQueryChange: (value: string) => void
  sort: LibrarySort
  onSortChange: (value: LibrarySort) => void
  projectFilter: ProjectFilter
  onProjectFilter: (value: ProjectFilter) => void
  exportFilter: ExportFilter
  onExportFilter: (value: ExportFilter) => void
  projects: number
  exports: number
  projectCounts: Record<ProjectFilter, number>
  exportCounts: Record<ExportFilter, number>
}

const sorts: { value: LibrarySort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'largest', label: 'Largest first' },
]

export function LibraryToolbar({
  scope,
  onScopeChange,
  query,
  onQueryChange,
  sort,
  onSortChange,
  projectFilter,
  onProjectFilter,
  exportFilter,
  onExportFilter,
  projects,
  exports,
  projectCounts,
  exportCounts,
}: LibraryToolbarProps) {
  const filters = scope === 'projects' ? PROJECT_FILTERS : EXPORT_FILTERS
  const activeFilter = scope === 'projects' ? projectFilter : exportFilter
  const counts = scope === 'projects' ? projectCounts : exportCounts
  const setFilter = (id: ProjectFilter | ExportFilter) => {
    if (scope === 'projects') onProjectFilter(id as ProjectFilter)
    else onExportFilter(id as ExportFilter)
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Library type">
        <button
          type="button"
          aria-pressed={scope === 'projects'}
          onClick={() => onScopeChange('projects')}
          className={cn(
            'inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-bold transition',
            scope === 'projects'
              ? 'border-accent/50 bg-accent/10 text-accent-soft'
              : 'border-line bg-panel/40 text-content-muted hover:border-line-bright hover:text-white',
          )}
        >
          <FolderKanban aria-hidden className="h-3.5 w-3.5" />
          Projects
          <span className="font-mono text-[10px] text-content-faint">{projects}</span>
        </button>
        <button
          type="button"
          aria-pressed={scope === 'exports'}
          onClick={() => onScopeChange('exports')}
          className={cn(
            'inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-bold transition',
            scope === 'exports'
              ? 'border-accent/50 bg-accent/10 text-accent-soft'
              : 'border-line bg-panel/40 text-content-muted hover:border-line-bright hover:text-white',
          )}
        >
          <FileVideo aria-hidden className="h-3.5 w-3.5" />
          Exports
          <span className="font-mono text-[10px] text-content-faint">{exports}</span>
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          aria-label={`Search ${scope}`}
          placeholder={`Search ${scope}…`}
          leadingIcon={<Search className="h-4 w-4" />}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          containerClassName="sm:max-w-xs"
        />
        <div className="flex items-center gap-2">
          <SlidersHorizontal aria-hidden className="h-4 w-4 text-content-faint" />
          <Select
            aria-label="Sort library"
            value={sort}
            onChange={(event) => onSortChange(event.target.value as LibrarySort)}
            options={sorts}
            containerClassName="w-44"
          />
        </div>
      </div>

      <div
        className="mt-4 flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label={`Filter ${scope}`}
      >
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={activeFilter === item.id}
            onClick={() => setFilter(item.id)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
              activeFilter === item.id
                ? 'border-accent/50 bg-accent/10 text-accent-soft'
                : 'border-line bg-panel/40 text-content-muted hover:border-line-bright hover:text-content',
            )}
          >
            {item.label}
            <span className="ml-1.5 font-mono text-[10px] text-content-faint">
              {counts[item.id as keyof typeof counts]}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
