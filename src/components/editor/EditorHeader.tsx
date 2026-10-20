import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Loader2,
  Redo2,
  Scan,
  SlidersHorizontal,
  Undo2,
} from 'lucide-react'
import type { Project } from '@/types/timeline'
import type { AutosaveState } from '@/hooks/useEditorAutosave'
import { useEditorStore } from '@/stores/editorStore'
import { cn } from '@/lib/utils'

interface EditorHeaderProps {
  project: Project
  save: AutosaveState
  safeGuides: boolean
  onSafeGuides: (value: boolean) => void
  onCustomize: () => void
  onExport: () => void
}

function saveLabel(save: AutosaveState): { label: string; className: string; icon: typeof CheckCircle2 } {
  if (save.status === 'saving') return { label: 'Saving…', className: 'text-accent-soft', icon: Loader2 }
  if (save.status === 'dirty') return { label: 'Unsaved edits', className: 'text-warning', icon: Loader2 }
  if (save.status === 'error') return { label: 'Autosave failed', className: 'text-danger', icon: AlertTriangle }
  return { label: 'Saved to device', className: 'text-success', icon: CheckCircle2 }
}

export function EditorHeader({
  project,
  save,
  safeGuides,
  onSafeGuides,
  onCustomize,
  onExport,
}: EditorHeaderProps) {
  const canUndo = useEditorStore((state) => state.past.length > 0)
  const canRedo = useEditorStore((state) => state.future.length > 0)
  const undo = useEditorStore((state) => state.undo)
  const redo = useEditorStore((state) => state.redo)
  const status = saveLabel(save)
  const Icon = status.icon

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line/70 bg-panel/90 px-3 backdrop-blur">
      <Link
        to={`/project/${project.id}`}
        className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-panel-alt px-2 text-[10px] font-bold text-content-muted transition hover:border-line-bright hover:text-white"
        title="Back to project"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        Project
      </Link>

      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-accent/40 bg-accent/15 text-[10px] font-black text-accent-soft">
        AE
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-extrabold text-white" title={project.name}>
          {project.name}
        </p>
        <p className="text-[8px] uppercase tracking-[0.14em] text-content-faint">Advanced editor</p>
      </div>

      <div className="ml-2 flex items-center gap-1 rounded-lg border border-line/70 bg-void/40 p-0.5">
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          className="rounded-md p-1.5 text-content-muted transition hover:bg-white/5 hover:text-white disabled:opacity-25"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
          className="rounded-md p-1.5 text-content-muted transition hover:bg-white/5 hover:text-white disabled:opacity-25"
        >
          <Redo2 className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>

      <button
        type="button"
        onClick={() => void save.saveNow()}
        title={save.error ? `Autosave failed: ${save.error}. Click to retry.` : 'Click to save now (Ctrl+S)'}
        className={cn('flex items-center gap-1 rounded-md px-1.5 py-1 text-[9px] font-semibold transition hover:bg-white/5', status.className)}
      >
        <Icon className={cn('h-3 w-3', save.status === 'saving' || save.status === 'dirty' ? 'animate-spin' : '')} aria-hidden />
        {status.label}
      </button>

      <div className="ml-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSafeGuides(!safeGuides)}
          aria-pressed={safeGuides}
          title="Toggle safe-area guides"
          className={cn(
            'flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[10px] font-bold transition',
            safeGuides
              ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
              : 'border-line bg-panel-alt text-content-muted hover:border-line-bright hover:text-white',
          )}
        >
          <Scan className="h-3.5 w-3.5" aria-hidden />
          Guides
        </button>
        <button
          type="button"
          onClick={onCustomize}
          className="flex h-8 items-center gap-1.5 rounded-lg border border-accent/35 bg-accent/10 px-2.5 text-[10px] font-bold text-accent-soft transition hover:bg-accent/20"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
          Customize
        </button>
        <button
          type="button"
          onClick={onExport}
          className="flex h-8 items-center gap-1.5 rounded-lg border border-accent/60 bg-accent-sheen px-3 text-[10px] font-extrabold text-white shadow-glow-sm transition hover:brightness-110"
        >
          <Download className="h-3.5 w-3.5" aria-hidden />
          Export
        </button>
      </div>
    </header>
  )
}
