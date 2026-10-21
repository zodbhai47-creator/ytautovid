import { useMemo, useState } from 'react'
import type { Project } from '@/types/timeline'
import { useLibraryData } from '@/hooks/useLibraryData'
import { useLibraryMaintenance } from '@/hooks/useLibraryMaintenance'
import type {
  ExportFilter,
  LibraryExport,
  LibrarySort,
} from '@/lib/libraryExports'
import {
  exportCounts as countExports,
  filterExports,
  filterProjects,
  projectCounts as countProjects,
  type LibraryScope,
  type ProjectFilter,
} from '@/lib/libraryFilters'

/** State and actions for the Library page; keeps the route file presentational. */
export function useLibraryController() {
  const data = useLibraryData()
  const [scope, setScope] = useState<LibraryScope>('projects')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<LibrarySort>('newest')
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>('all')
  const [exportFilter, setExportFilter] = useState<ExportFilter>('all')
  const [selectMode, setSelectMode] = useState(false)
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set())
  const [selectedExports, setSelectedExports] = useState<Set<string>>(new Set())

  const projectList = useMemo(() => data.projects ?? [], [data.projects])
  const exportList = useMemo(() => data.exports ?? [], [data.exports])
  const pCounts = useMemo(() => countProjects(projectList), [projectList])
  const eCounts = useMemo(() => countExports(exportList), [exportList])
  const visibleProjects = useMemo(
    () =>
      filterProjects(
        projectList,
        query,
        projectFilter,
        sort,
        data.storage?.projectSizes ?? {},
      ),
    [projectList, query, projectFilter, sort, data.storage],
  )
  const visibleExports = useMemo(
    () => filterExports(exportList, query, exportFilter, sort),
    [exportList, query, exportFilter, sort],
  )
  const visible = scope === 'projects' ? visibleProjects : visibleExports
  const selectedItems = scope === 'projects' ? selectedProjects : selectedExports
  const selectedProjectItems = projectList.filter((item) => selectedProjects.has(item.id))
  const selectedExportItems = exportList.filter((item) => selectedExports.has(item.id))
  const selectedCount =
    scope === 'projects' ? selectedProjectItems.length : selectedExportItems.length
  const allVisibleSelected =
    visible.length > 0 && visible.every((item) => selectedItems.has(item.id))

  const clearSelection = () => {
    setSelectedProjects(new Set())
    setSelectedExports(new Set())
  }

  const maintenance = useLibraryMaintenance({
    refresh: data.refresh,
    onDeleted: clearSelection,
  })

  const changeScope = (next: LibraryScope) => {
    setScope(next)
    setQuery('')
    setSelectMode(false)
    clearSelection()
  }

  const changeQuery = (value: string) => {
    setQuery(value)
    clearSelection()
  }

  const changeProjectFilter = (value: ProjectFilter) => {
    setProjectFilter(value)
    clearSelection()
  }

  const changeExportFilter = (value: ExportFilter) => {
    setExportFilter(value)
    clearSelection()
  }

  const resetFilters = () => {
    setQuery('')
    setProjectFilter('all')
    setExportFilter('all')
    clearSelection()
  }

  const toggleSelectMode = () => {
    setSelectMode((value) => !value)
    clearSelection()
  }

  const toggleProject = (project: Project) => {
    setSelectedProjects((current) => {
      const next = new Set(current)
      if (next.has(project.id)) next.delete(project.id)
      else next.add(project.id)
      return next
    })
  }

  const toggleExport = (item: LibraryExport) => {
    setSelectedExports((current) => {
      const next = new Set(current)
      if (next.has(item.id)) next.delete(item.id)
      else next.add(item.id)
      return next
    })
  }

  const selectAllVisible = () => {
    if (scope === 'projects') setSelectedProjects(new Set(visibleProjects.map((item) => item.id)))
    else setSelectedExports(new Set(visibleExports.map((item) => item.id)))
  }

  const requestBulkDelete = () => {
    if (scope === 'projects') maintenance.requestProjectBulk(selectedProjectItems)
    else maintenance.requestExportBulk(selectedExportItems)
  }

  return {
    ...data,
    scope,
    query,
    sort,
    projectFilter,
    exportFilter,
    selectMode,
    selectedProjects,
    selectedExports,
    selectedCount,
    allVisibleSelected,
    pCounts,
    eCounts,
    visibleProjects,
    visibleExports,
    visible,
    changeScope,
    changeQuery,
    changeProjectFilter,
    changeExportFilter,
    setSort,
    resetFilters,
    toggleSelectMode,
    toggleProject,
    toggleExport,
    selectAllVisible,
    clearSelection,
    requestBulkDelete,
    ...maintenance,
  }
}
