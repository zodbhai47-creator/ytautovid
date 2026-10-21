import { useNavigate } from 'react-router-dom'
import { CheckSquare, FileVideo, FolderOpen, Plus } from 'lucide-react'
import { Button, ConfirmDialog, EmptyState } from '@/components/ui'
import { ExportCard } from '@/components/library/ExportCard'
import { LibraryBulkBar } from '@/components/library/LibraryBulkBar'
import { LibrarySkeleton } from '@/components/library/LibrarySkeleton'
import { LibraryStoragePanel, LocalOnlyNote } from '@/components/library/LibraryStoragePanel'
import { LibraryToolbar } from '@/components/library/LibraryToolbar'
import { ProjectCard } from '@/components/project/ProjectCard'
import { useLibraryController } from '@/hooks/useLibraryController'
import { formatBytes } from '@/lib/utils'

export function LibraryPage() {
  const navigate = useNavigate()
  const library = useLibraryController()
  const {
    projects,
    exports,
    storage,
    error,
    refresh,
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
    requestDelete,
    requestBulkDelete,
    pendingDelete,
    deleteMeta,
    deleting,
    confirmDelete,
    cancelDelete,
    stockConfirm,
    setStockConfirm,
    clearingStock,
    clearStock,
    downloadingId,
    download,
  } = library

  const empty = scope === 'projects' ? pCounts.all === 0 : eCounts.all === 0
  const filtered =
    query.trim() !== '' ||
    (scope === 'projects' ? projectFilter !== 'all' : exportFilter !== 'all')

  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-8 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Workspace</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">Library</h1>
          <p className="mt-1.5 text-sm text-content-muted">
            Every project and export, stored in this browser.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant={selectMode ? 'secondary' : 'ghost'} onClick={toggleSelectMode}>
            <CheckSquare aria-hidden className="h-4 w-4" />
            {selectMode ? 'Cancel selection' : 'Select'}
          </Button>
          <Button onClick={() => navigate('/')}>
            <Plus aria-hidden className="h-4 w-4" />
            New project
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="min-w-0">
          <LibraryToolbar
            scope={scope}
            onScopeChange={changeScope}
            query={query}
            onQueryChange={changeQuery}
            sort={sort}
            onSortChange={setSort}
            projectFilter={projectFilter}
            onProjectFilter={changeProjectFilter}
            exportFilter={exportFilter}
            onExportFilter={changeExportFilter}
            projects={pCounts.all}
            exports={eCounts.all}
            projectCounts={pCounts}
            exportCounts={eCounts}
          />

          {error ? (
            <div
              role="alert"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-xs text-danger"
            >
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={refresh}>
                Retry
              </Button>
            </div>
          ) : null}

          <div className="mt-5">
            {projects === null || exports === null ? (
              <LibrarySkeleton scope={scope} />
            ) : visible.length > 0 ? (
              <>
                {selectMode ? (
                  <LibraryBulkBar
                    scope={scope}
                    selected={selectedCount}
                    visible={visible.length}
                    allSelected={allVisibleSelected}
                    onSelectAll={selectAllVisible}
                    onClear={clearSelection}
                    onDelete={requestBulkDelete}
                  />
                ) : null}
                <div className="mb-2 flex items-center justify-between">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-content-faint">
                    {visible.length} {scope === 'projects' ? 'project' : 'export'}
                    {visible.length === 1 ? '' : 's'}
                  </p>
                  {filtered ? (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="text-[10px] font-semibold text-content-faint transition hover:text-white"
                    >
                      Clear filters
                    </button>
                  ) : null}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {scope === 'projects'
                    ? visibleProjects.map((project) => (
                        <ProjectCard
                          key={project.id}
                          project={project}
                          size={storage?.projectSizes[project.id] ?? 0}
                          selectable={selectMode}
                          selected={selectedProjects.has(project.id)}
                          onSelect={toggleProject}
                          onDelete={requestDelete}
                        />
                      ))
                    : visibleExports.map((item) => (
                        <ExportCard
                          key={item.id}
                          item={item}
                          selectable={selectMode}
                          selected={selectedExports.has(item.id)}
                          downloading={downloadingId === item.id}
                          onSelect={toggleExport}
                          onOpen={(target) => navigate(`/project/${target.projectId}`)}
                          onDownload={download}
                          onDelete={requestDelete}
                        />
                      ))}
                </div>
              </>
            ) : (
              <EmptyState
                icon={scope === 'projects' ? FolderOpen : FileVideo}
                title={
                  empty
                    ? scope === 'projects'
                      ? 'No projects yet'
                      : 'No exports yet'
                    : filtered
                      ? `No ${scope} match those filters`
                      : `Nothing in this ${scope} filter`
                }
                description={
                  empty
                    ? scope === 'projects'
                      ? 'Start with camera footage or a voiceover. Projects appear here as soon as they are created.'
                      : 'Open a ready project and export an MP4 or WebM. Saved files appear here with real sizes.'
                    : 'Try a different name, or clear the filters.'
                }
                action={
                  empty ? (
                    scope === 'projects' ? (
                      <Button size="sm" onClick={() => navigate('/')}>
                        <Plus aria-hidden className="h-3.5 w-3.5" />
                        Create a project
                      </Button>
                    ) : (
                      <Button size="sm" variant="secondary" onClick={() => changeScope('projects')}>
                        View projects
                      </Button>
                    )
                  ) : (
                    <Button size="sm" variant="secondary" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  )
                }
              />
            )}
          </div>
        </section>

        <aside className="space-y-4">
          <LibraryStoragePanel
            storage={storage}
            clearingStock={clearingStock}
            onClearStock={() => setStockConfirm(true)}
          />
          <LocalOnlyNote />
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={deleteMeta.title}
        description={deleteMeta.description}
        confirmLabel={deleteMeta.confirmLabel}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />

      <ConfirmDialog
        open={stockConfirm}
        title="Clear the stock cache?"
        description={
          storage
            ? `${storage.stockCount} cached stock file${
                storage.stockCount === 1 ? '' : 's'
              } (${formatBytes(storage.stock)}) will be removed. Projects, timelines and exports are not affected.`
            : 'Cached stock media will be removed. Projects, timelines and exports are not affected.'
        }
        confirmLabel="Clear cache"
        loading={clearingStock}
        onConfirm={clearStock}
        onCancel={() => setStockConfirm(false)}
      />
    </div>
  )
}
