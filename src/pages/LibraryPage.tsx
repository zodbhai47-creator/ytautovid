import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Database, FolderOpen, HardDrive, Plus, Search, SlidersHorizontal, Trash2 } from 'lucide-react'
import type { Project } from '@/types/timeline'
import { Button, ConfirmDialog, EmptyState, Input, Select, useToast } from '@/components/ui'
import { ProjectCard } from '@/components/project/ProjectCard'
import { deleteProject, storageErrorMessage } from '@/lib/db'
import { useProjects, useStorageEstimate } from '@/hooks/useProjects'
import { cn, formatBytes } from '@/lib/utils'

type FilterId = 'all' | 'ready' | 'draft' | 'error'

const filters: { id: FilterId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'ready', label: 'Ready' },
  { id: 'draft', label: 'Drafts' },
  { id: 'error', label: 'Needs attention' },
]

export function LibraryPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { projects, error, refresh } = useProjects()
  const storage = useStorageEstimate()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('newest')
  const [filter, setFilter] = useState<FilterId>('all')
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState(false)

  const percent = storage.quota > 0 ? Math.min(100, (storage.usage / storage.quota) * 100) : 0

  const counts = useMemo(() => {
    const list = projects ?? []
    return {
      all: list.length,
      ready: list.filter((project) => project.status === 'ready').length,
      draft: list.filter((project) => project.status === 'draft').length,
      error: list.filter((project) => project.status === 'error').length,
    } satisfies Record<FilterId, number>
  }, [projects])

  const visible = useMemo(() => {
    const list = projects ?? []
    const needle = query.trim().toLowerCase()
    const matches = list.filter(
      (project) =>
        (filter === 'all' || project.status === filter) &&
        (!needle || project.name.toLowerCase().includes(needle)),
    )
    if (sort === 'oldest') return [...matches].sort((left, right) => left.updatedAt - right.updatedAt)
    if (sort === 'name') return [...matches].sort((left, right) => left.name.localeCompare(right.name))
    return [...matches].sort((left, right) => right.updatedAt - left.updatedAt)
  }, [projects, query, filter, sort])

  const confirmDelete = async () => {
    if (!deleteTarget) return
    const name = deleteTarget.name
    setDeleting(true)
    try {
      await deleteProject(deleteTarget.id)
      setDeleteTarget(null)
      refresh()
      storage.refresh()
      toast({
        title: 'Project deleted',
        description: `${name} was removed from this browser.`,
        variant: 'success',
      })
    } catch (cause) {
      toast({
        title: 'Could not delete project',
        description: storageErrorMessage(cause),
        variant: 'error',
      })
    } finally {
      setDeleting(false)
    }
  }

  const resetFilters = () => {
    setQuery('')
    setFilter('all')
  }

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
        <Button onClick={() => navigate('/')}>
          <Plus aria-hidden className="h-4 w-4" />
          New project
        </Button>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="min-w-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Input
              aria-label="Search projects"
              placeholder="Search projects…"
              leadingIcon={<Search className="h-4 w-4" />}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              containerClassName="sm:max-w-xs"
            />
            <div className="flex items-center gap-2">
              <SlidersHorizontal aria-hidden className="h-4 w-4 text-content-faint" />
              <Select
                aria-label="Sort projects"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                options={[
                  { value: 'newest', label: 'Newest first' },
                  { value: 'oldest', label: 'Oldest first' },
                  { value: 'name', label: 'Name A–Z' },
                ]}
                containerClassName="w-40"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter projects">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                  filter === item.id
                    ? 'border-accent/50 bg-accent/10 text-accent-soft'
                    : 'border-line bg-panel/40 text-content-muted hover:border-line-bright hover:text-content',
                )}
              >
                {item.label}
                <span className="ml-1.5 font-mono text-[10px] text-content-faint">{counts[item.id]}</span>
              </button>
            ))}
          </div>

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
            {projects === null ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {[0, 1, 2, 3].map((index) => (
                  <div
                    key={index}
                    className="h-56 animate-pulse rounded-xl border border-line/60 bg-panel/40"
                  />
                ))}
              </div>
            ) : visible.length > 0 ? (
              <>
                <div className="mb-2 flex items-center justify-between">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-content-faint">
                    {visible.length} project{visible.length === 1 ? '' : 's'}
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {visible.map((project) => (
                    <ProjectCard key={project.id} project={project} onDelete={setDeleteTarget} />
                  ))}
                </div>
              </>
            ) : (
              <EmptyState
                icon={FolderOpen}
                title={
                  counts.all === 0
                    ? 'Your library is empty'
                    : query
                      ? 'No projects match that search'
                      : 'Nothing in this filter'
                }
                description={
                  counts.all === 0
                    ? 'Projects appear here as soon as you upload footage. Exports land in the same card.'
                    : 'Try a different name, or clear the filters.'
                }
                action={
                  counts.all === 0 ? (
                    <Button size="sm" onClick={() => navigate('/')}>
                      <Plus aria-hidden className="h-3.5 w-3.5" />
                      Create a project
                    </Button>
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
          <div className="panel p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HardDrive aria-hidden className="h-4 w-4 text-accent-soft" />
                <h2 className="text-sm font-bold text-white">Browser storage</h2>
              </div>
              <span className="font-mono text-[10px] text-content-faint">{percent.toFixed(1)}%</span>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-500"
                style={{ width: `${Math.max(percent, 0.75)}%` }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-content-faint">
              <span>{formatBytes(storage.usage)} used</span>
              <span>{storage.quota > 0 ? `${formatBytes(storage.quota)} quota` : 'quota unavailable'}</span>
            </div>

            <p className="mt-4 text-[11px] leading-relaxed text-content-faint">
              Uploads, timelines and exports live in IndexedDB. Clearing browser data deletes them
              permanently.
            </p>

            <Button
              size="sm"
              variant="secondary"
              className="mt-4 w-full"
              onClick={() =>
                toast({
                  title: 'Stock cache is already empty',
                  description: 'Cache management arrives with the stock engine in Phase 5.',
                })
              }
            >
              <Trash2 aria-hidden className="h-3.5 w-3.5" />
              Clear stock cache
            </Button>
          </div>

          <div className="rounded-xl border border-line/60 bg-panel/40 p-4">
            <div className="flex items-center gap-2">
              <Database aria-hidden className="h-3.5 w-3.5 text-content-faint" />
              <p className="text-[11px] font-bold uppercase tracking-wider text-content-muted">
                Local-only by design
              </p>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-content-faint">
              Projects do not sync between devices. Cloud sync can be added later without changing
              the timeline format.
            </p>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this project?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" and its uploaded files will be removed from this browser.`
            : ''
        }
        confirmLabel="Delete project"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
