import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AudioLines,
  Captions,
  Clapperboard,
  Download,
  Globe2,
  Image as ImageIcon,
  Map as MapIcon,
  MousePointer2,
  Music,
  Redo2,
  Settings2,
  Shapes,
  Type,
  Undo2,
} from 'lucide-react'
import type { Project } from '@/types/timeline'
import { Button, EmptyState, useToast } from '@/components/ui'
import { TimelinePanel } from '@/components/editor/TimelinePanel'
import { TimelinePreview } from '@/components/preview/TimelinePreview'
import { getProject, storageErrorMessage } from '@/lib/db'
import { readDirector } from '@/lib/pipeline/read'
import { cn, formatTime, formatTimecode } from '@/lib/utils'

const ExportDialog = lazy(() =>
  import('@/components/export/ExportDialog').then((module) => ({ default: module.ExportDialog })),
)

const railTabs = [
  { id: 'media', label: 'Media', icon: ImageIcon },
  { id: 'stock', label: 'Stock', icon: Globe2 },
  { id: 'graphics', label: 'Graphics', icon: Shapes },
  { id: 'maps', label: 'Maps', icon: MapIcon },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'music', label: 'Music', icon: Music },
  { id: 'sfx', label: 'SFX', icon: AudioLines },
  { id: 'captions', label: 'Captions', icon: Captions },
]

const shortcuts = [
  ['J / K / L', 'Play backward · pause · forward'],
  ['Space', 'Play / pause'],
  ['S', 'Split at playhead'],
  ['Del', 'Delete selection'],
  ['Ctrl Z', 'Undo'],
]

export function EditorPage() {
  const { id = '' } = useParams<{ id: string }>()
  const toast = useToast()
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const timeline = project?.timeline
  const director = project ? readDirector(project) : null
  const graphics = timeline?.tracks.find((track) => track.type === 'graphics')?.items.length ?? 0
  const maps = timeline?.tracks.find((track) => track.type === 'maps')?.items.length ?? 0

  useEffect(() => {
    let alive = true
    getProject(id)
      .then((found) => {
        if (!alive) return
        setProject(found)
        setLoading(false)
      })
      .catch((cause: unknown) => {
        if (!alive) return
        setLoadError(storageErrorMessage(cause))
        setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [id])

  const phaseNote = () =>
    toast({
      title: 'Manual editing lands in Phase 9',
      description: 'Trim, split, inspector and undo history arrive together. The generated timeline is read-only for now.',
    })

  if (loading) {
    return (
      <div className="flex h-[calc(100dvh-3.5rem)] items-center justify-center bg-[#08080c] text-xs text-content-faint">
        Loading timeline…
      </div>
    )
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-xl px-5 py-16">
        <EmptyState
          icon={Clapperboard}
          title="Project not found"
          description={loadError ?? 'This project is not stored in this browser profile.'}
          action={
            <Link to="/">
              <Button>Back to dashboard</Button>
            </Link>
          }
        />
      </div>
    )
  }

  const portrait = Boolean(timeline && timeline.height > timeline.width)

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] min-h-[560px] flex-col bg-[#08080c]">
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line/70 bg-panel/50 px-3">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            to={`/project/${project.id}`}
            aria-label="Back to project"
            title="Back to project"
            className="rounded-md p-1.5 text-content-muted transition hover:bg-white/5 hover:text-white"
          >
            <Clapperboard aria-hidden className="h-4 w-4" />
          </Link>
          <span aria-hidden className="h-4 w-px bg-line" />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-content">{project.name}</p>
            <p className="flex items-center gap-1.5 text-[10px] text-content-faint">
              <span
                aria-hidden
                className={cn(
                  'h-1 w-1 rounded-full',
                  timeline ? 'bg-success' : project.status === 'error' ? 'bg-danger' : 'bg-content-faint',
                )}
              />
              {timeline
                ? `${formatTime(timeline.duration)} · ${director?.plan.beats.length ?? 0} beats · ${graphics} graphics · ${maps} maps`
                : 'No generated timeline yet'}
            </p>
          </div>
        </div>

        <div className="hidden items-center gap-1 md:flex">
          <button type="button" disabled aria-label="Undo" className="rounded-md p-1.5 text-content-faint opacity-40">
            <Undo2 className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" disabled aria-label="Redo" className="rounded-md p-1.5 text-content-faint opacity-40">
            <Redo2 className="h-4 w-4" aria-hidden />
          </button>
          <span aria-hidden className="mx-1 h-4 w-px bg-line" />
          <span className="font-mono text-[11px] text-content-faint">{formatTimecode(0)}</span>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={phaseNote}>
            <Settings2 aria-hidden className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Customize</span>
          </Button>
          <Button size="sm" onClick={() => setExportOpen(true)} disabled={!timeline}>
            <Download aria-hidden className="h-3.5 w-3.5" />
            Export
          </Button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <nav
          aria-label="Editor tools"
          className="hidden w-[58px] shrink-0 flex-col border-r border-line/70 bg-panel/30 py-1 sm:flex"
        >
          {railTabs.map((tab, index) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                type="button"
                onClick={phaseNote}
                aria-pressed={index === 0}
                title={tab.label}
                className={cn(
                  'relative flex flex-col items-center gap-1 px-1 py-2.5 text-[9px] font-semibold transition',
                  index === 0
                    ? 'bg-accent/[0.08] text-accent-soft'
                    : 'text-content-faint hover:bg-white/[0.03] hover:text-content',
                )}
              >
                {index === 0 ? (
                  <span aria-hidden className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-r bg-accent" />
                ) : null}
                <Icon aria-hidden className="h-[17px] w-[17px]" />
                {tab.label}
              </button>
            )
          })}
        </nav>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="relative flex min-h-0 flex-1 items-center justify-center bg-[#0a0a0f] p-4 lg:p-6">
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-grid opacity-[0.18]" />
            {timeline ? (
              <TimelinePreview
                project={project}
                timeline={timeline}
                className={portrait ? 'h-full max-h-[62vh] w-auto max-w-full' : 'w-full max-w-3xl'}
              />
            ) : (
              <div className="relative aspect-video w-full max-w-3xl overflow-hidden rounded-lg border border-line/80 bg-black checker shadow-panel">
                <div className="absolute left-2.5 top-2.5 z-10 rounded border border-line/70 bg-black/60 px-1.5 py-0.5 font-mono text-[9px] text-content-faint">
                  16:9 · 1920 × 1080
                </div>
                <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-panel/80 text-content-faint">
                    <Clapperboard aria-hidden className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-content">No timeline yet</p>
                    <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-content-faint">
                      Generate the project to build the first draft. Preview and export will share this
                      renderer.
                    </p>
                  </div>
                  <Link to={`/project/${project.id}`}>
                    <Button size="sm" variant="secondary">
                      Back to project
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </div>

          <TimelinePanel onAction={phaseNote} timeline={timeline} />
        </div>

        <aside className="hidden w-[276px] shrink-0 flex-col overflow-y-auto border-l border-line/70 bg-panel/30 xl:flex">
          <div className="flex h-9 items-center border-b border-line/60 px-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-content-muted">Inspector</p>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center gap-2 px-5 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-panel-alt text-content-faint">
              <MousePointer2 aria-hidden className="h-4 w-4" />
            </span>
            <p className="text-xs font-semibold text-content">Timeline is read-only</p>
            <p className="text-[10px] leading-relaxed text-content-faint">
              {timeline
                ? `${director?.plan.title ?? 'Generated cut'} — ${timeline.tracks.find((track) => track.type === 'broll')?.items.length ?? 0} b-roll clips, ${graphics} graphics, ${maps} maps, ${timeline.captions.groups.length} caption cards.`
                : 'Generate a draft to inspect beats, clips and captions.'}
            </p>
          </div>
          <div className="border-t border-line/60 p-3">
            <p className="mb-2 text-[9px] font-bold uppercase tracking-[0.16em] text-content-faint">Shortcuts</p>
            <dl className="space-y-1.5">
              {shortcuts.map(([key, label]) => (
                <div key={key} className="flex items-center justify-between gap-2">
                  <dt className="text-[10px] text-content-faint">{label}</dt>
                  <dd className="kbd">{key}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>

      {exportOpen ? (
        <Suspense fallback={null}>
          <ExportDialog
            open
            project={project}
            onClose={() => setExportOpen(false)}
            onProject={setProject}
          />
        </Suspense>
      ) : null}
    </div>
  )
}
