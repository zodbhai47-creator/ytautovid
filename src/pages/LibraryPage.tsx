import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Database, FolderOpen, HardDrive, Plus, Search, SlidersHorizontal, Trash2 } from 'lucide-react'
import { Button, EmptyState, Input, Select, useToast } from '@/components/ui'
import { cn, formatBytes } from '@/lib/utils'

const filters = [
  { id: 'all', label: 'All' },
  { id: 'ready', label: 'Ready' },
  { id: 'draft', label: 'Drafts' },
  { id: 'error', label: 'Needs attention' },
]

export function LibraryPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('newest')
  const [filter, setFilter] = useState('all')
  const [usage, setUsage] = useState(0)
  const [quota, setQuota] = useState(0)

  useEffect(() => {
    let cancelled = false
    if (!navigator.storage?.estimate) return
    navigator.storage
      .estimate()
      .then((estimate) => {
        if (cancelled) return
        setUsage(estimate.usage ?? 0)
        setQuota(estimate.quota ?? 0)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])

  const percent = quota > 0 ? Math.min(100, (usage / quota) * 100) : 0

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
                <span className="ml-1.5 font-mono text-[10px] text-content-faint">0</span>
              </button>
            ))}
          </div>

          <div className="mt-5">
            <EmptyState
              icon={FolderOpen}
              title={query ? 'No projects match that search' : 'Your library is empty'}
              description={
                query
                  ? 'Try a different name, or clear the search field.'
                  : 'Projects appear here as soon as you upload footage. Exports land in the same card.'
              }
              action={
                query ? (
                  <Button size="sm" variant="secondary" onClick={() => setQuery('')}>
                    Clear search
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => navigate('/')}>
                    <Plus aria-hidden className="h-3.5 w-3.5" />
                    Create a project
                  </Button>
                )
              }
            />
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-line/60 bg-panel/30 px-3.5 py-2.5">
            <p className="text-[11px] text-content-faint">
              Select multiple cards to delete in bulk — available once you have projects.
            </p>
            <Button size="sm" variant="ghost" disabled>
              <Trash2 aria-hidden className="h-3.5 w-3.5" />
              Delete selected
            </Button>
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
              <span>{formatBytes(usage)} used</span>
              <span>{quota > 0 ? `${formatBytes(quota)} quota` : 'quota unavailable'}</span>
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
    </div>
  )
}
