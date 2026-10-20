import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, Clapperboard, Pencil, Sparkles, Trash2, X } from 'lucide-react'
import type { Project } from '@/types/timeline'
import { Button, Input } from '@/components/ui'
import { PROJECT_STATUS } from '@/lib/projectStatus'
import { cn, formatRelative } from '@/lib/utils'

export interface ProjectHeaderProps {
  project: Project
  assetCount: number
  generating?: boolean
  onRename: (name: string) => Promise<boolean>
  onGenerate: () => void
  onDelete: () => void
}

export function ProjectHeader({
  project,
  assetCount,
  generating = false,
  onRename,
  onGenerate,
  onDelete,
}: ProjectHeaderProps) {
  const navigate = useNavigate()
  const [renaming, setRenaming] = useState(false)
  const [draft, setDraft] = useState(project.name)
  const [saving, setSaving] = useState(false)
  const status = PROJECT_STATUS[project.status]
  const created = new Date(project.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  const startRename = () => {
    setDraft(project.name)
    setRenaming(true)
  }

  const cancelRename = () => {
    setDraft(project.name)
    setRenaming(false)
  }

  const saveName = async () => {
    const name = draft.trim().slice(0, 80)
    if (!name || name === project.name) {
      cancelRename()
      return
    }
    setSaving(true)
    const saved = await onRename(name)
    setSaving(false)
    if (saved) setRenaming(false)
  }

  return (
    <>
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-content-muted transition hover:text-white"
      >
        <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
        Dashboard
      </Link>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider',
                status.border,
                status.text,
              )}
            >
              <span aria-hidden className={cn('h-1.5 w-1.5 rounded-full', status.dot)} />
              {status.label}
            </span>
            <span className="font-mono text-[10px] text-content-faint">
              {project.mode === 'talking-head' ? 'TALKING HEAD' : 'VOICEOVER'} · ID {project.id.slice(0, 10)}
            </span>
          </div>

          {renaming ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    void saveName()
                  }
                  if (event.key === 'Escape') cancelRename()
                }}
                maxLength={80}
                disabled={saving}
                aria-label="Project name"
                autoFocus
                containerClassName="max-w-md"
              />
              <Button size="icon" onClick={() => void saveName()} isLoading={saving} aria-label="Save name">
                <Check aria-hidden className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={cancelRename} disabled={saving} aria-label="Cancel rename">
                <X aria-hidden className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="mt-2 flex min-w-0 items-center gap-2">
              <h1 className="truncate text-3xl font-extrabold tracking-tight text-white">{project.name}</h1>
              <button
                type="button"
                onClick={startRename}
                aria-label="Rename project"
                className="shrink-0 rounded-md p-1.5 text-content-faint transition hover:bg-white/5 hover:text-white"
              >
                <Pencil aria-hidden className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <p className="mt-1 text-sm text-content-muted">
            {assetCount} source file{assetCount === 1 ? '' : 's'} · Created {created} · Updated{' '}
            {formatRelative(project.updatedAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => navigate(`/editor/${project.id}`)}>
            <Clapperboard aria-hidden className="h-4 w-4" />
            Open editor
          </Button>
          <Button onClick={onGenerate} isLoading={generating} disabled={generating}>
            <Sparkles aria-hidden className="h-4 w-4" />
            {generating ? 'Working…' : project.timeline ? 'Regenerate' : 'Generate'}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete project"
            onClick={onDelete}
            className="text-content-faint hover:text-danger"
          >
            <Trash2 aria-hidden className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </>
  )
}
