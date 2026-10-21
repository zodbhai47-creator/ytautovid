import { Link } from 'react-router-dom'
import { Check, Film, Trash2 } from 'lucide-react'
import type { Project } from '@/types/timeline'
import { readIngest } from '@/lib/ingest'
import { PROJECT_STATUS } from '@/lib/projectStatus'
import { cn, formatBytes, formatRelative, formatTime } from '@/lib/utils'

export interface ProjectCardProps {
  project: Project
  onDelete?: (project: Project) => void
  selectable?: boolean
  selected?: boolean
  onSelect?: (project: Project) => void
  /** Real bytes for uploads + generated audio + saved exports. */
  size?: number
  className?: string
}

export function ProjectCard({
  project,
  onDelete,
  selectable = false,
  selected = false,
  onSelect,
  size = 0,
  className,
}: ProjectCardProps) {
  const summary = readIngest(project)
  const status = PROJECT_STATUS[project.status]
  const clipLabel = `${summary?.fileCount ?? 0} file${summary?.fileCount === 1 ? '' : 's'}`

  const content = (
    <>
      <div className="relative aspect-video overflow-hidden border-b border-line/60 bg-void">
        {summary?.thumbnail ? (
          <img
            src={summary.thumbnail}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,rgba(124,58,237,0.22),transparent_60%)]">
            <Film aria-hidden className="h-7 w-7 text-content-faint" />
          </div>
        )}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-void/90 to-transparent" />
        {summary ? (
          <>
            <span className="absolute bottom-2 left-2.5 rounded border border-white/10 bg-black/65 px-1.5 py-0.5 font-mono text-[10px] text-content">
              {formatTime(summary.duration)}
            </span>
            <span className="absolute bottom-2 right-2.5 rounded border border-white/10 bg-black/65 px-1.5 py-0.5 font-mono text-[10px] text-content-faint">
              {clipLabel}
            </span>
          </>
        ) : (
          <span className="absolute bottom-2 left-2.5 rounded border border-white/10 bg-black/65 px-1.5 py-0.5 font-mono text-[10px] text-content-faint">
            No media
          </span>
        )}
      </div>

      <div className="p-4">
        <h3 className="truncate pr-8 text-sm font-bold text-white">{project.name}</h3>
        <div className="mt-1.5 flex min-w-0 items-center gap-1.5 text-[10px] text-content-faint">
          <span className={cn('inline-flex items-center gap-1 font-mono uppercase tracking-wide', status.text)}>
            <span className={cn('h-1.5 w-1.5 rounded-full', status.dot)} />
            {status.label}
          </span>
          <span aria-hidden>·</span>
          <span className="truncate">{formatRelative(project.updatedAt)}</span>
          {size > 0 ? (
            <>
              <span aria-hidden>·</span>
              <span className="shrink-0 font-mono">{formatBytes(size)}</span>
            </>
          ) : null}
        </div>
      </div>
    </>
  )

  return (
    <article
      className={cn(
        'group relative overflow-hidden rounded-xl border bg-panel transition duration-200',
        'hover:-translate-y-0.5 hover:border-line-bright hover:shadow-panel',
        selected ? 'border-accent/70 ring-2 ring-accent/25' : 'border-line/80',
        className,
      )}
    >
      {selectable ? (
        <button
          type="button"
          onClick={() => onSelect?.(project)}
          aria-label={selected ? `Deselect ${project.name}` : `Select ${project.name}`}
          aria-pressed={selected}
          className="block w-full text-left"
        >
          {content}
        </button>
      ) : (
        <Link to={`/project/${project.id}`} className="block focus-visible:outline-none">
          {content}
        </Link>
      )}

      {selectable ? (
        <span
          aria-hidden
          className={cn(
            'pointer-events-none absolute left-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-md border shadow',
            selected
              ? 'border-accent bg-accent text-white'
              : 'border-white/30 bg-black/60 text-transparent',
          )}
        >
          <Check className="h-3.5 w-3.5" />
        </span>
      ) : onDelete ? (
        <button
          type="button"
          onClick={() => onDelete(project)}
          aria-label={`Delete ${project.name}`}
          title={`Delete ${project.name}`}
          className={cn(
            'absolute right-2.5 top-2.5 rounded-md border border-white/10 bg-black/60 p-1.5 text-content-faint backdrop-blur',
            'opacity-100 transition hover:border-danger/40 hover:bg-danger/20 hover:text-danger',
            'sm:opacity-0 sm:focus-visible:opacity-100 sm:group-hover:opacity-100',
          )}
        >
          <Trash2 aria-hidden className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </article>
  )
}
