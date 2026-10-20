import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Film,
  FolderKanban,
  FolderPlus,
  HardDrive,
  Palette,
  Plus,
} from 'lucide-react'
import type { Project } from '@/types/timeline'
import { Button, ConfirmDialog, EmptyState, useToast } from '@/components/ui'
import { DropZone } from '@/components/dashboard/DropZone'
import { PipelineCard } from '@/components/dashboard/PipelineCard'
import { CreateProjectDialog } from '@/components/project/CreateProjectDialog'
import { ProjectCard } from '@/components/project/ProjectCard'
import { classifyFiles } from '@/lib/ingest'
import { deleteProject, storageErrorMessage } from '@/lib/db'
import { useProjects, useStorageEstimate } from '@/hooks/useProjects'
import { BUILT_IN_STYLES } from '@/lib/stylePresets'
import { formatBytes } from '@/lib/utils'

interface PendingUpload {
  videos: File[]
  voice: File | null
}

export function DashboardPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { projects, error, refresh } = useProjects()
  const storage = useStorageEstimate()
  const [pending, setPending] = useState<PendingUpload | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState(false)
  const videoInput = useRef<HTMLInputElement>(null)

  const acceptFiles = (incoming: FileList | File[] | null) => {
    if (!incoming) return
    const files = Array.from(incoming)
    if (files.length === 0) return
    const { videos, audios, rejected } = classifyFiles(files)

    if (rejected.length > 0) {
      toast({
        title: `${rejected.length} file${rejected.length === 1 ? '' : 's'} skipped`,
        description: rejected.map((file) => file.name).join(', '),
        variant: 'warning',
      })
    }
    if (videos.length === 0) {
      toast({
        title: 'Choose a video first',
        description: 'MP4, MOV or WebM is the primary source. The voiceover can be added in the next step.',
        variant: 'info',
      })
      return
    }

    setPending({ videos, voice: audios[0] ?? null })
  }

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

  const recent = projects?.slice(0, 6) ?? []
  const draftCount = projects?.filter((project) => project.status === 'draft').length ?? 0
  const exportCount = projects?.reduce((total, project) => total + project.exports.length, 0) ?? 0

  const stats = [
    {
      label: 'Projects',
      value: String(projects?.length ?? 0),
      hint: projects?.length ? `${draftCount} draft${draftCount === 1 ? '' : 's'}` : 'No projects yet',
      icon: FolderKanban,
    },
    {
      label: 'Exports',
      value: String(exportCount),
      hint: 'MP4 or WebM',
      icon: Film,
    },
    {
      label: 'Storage',
      value: formatBytes(storage.usage),
      hint: storage.quota ? `${formatBytes(storage.quota)} quota` : 'Browser quota',
      icon: HardDrive,
    },
    {
      label: 'Styles',
      value: String(BUILT_IN_STYLES.length),
      hint: 'Built-in presets',
      icon: Palette,
    },
  ]

  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-8 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Workspace</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">Dashboard</h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-content-muted">
            Bring raw footage. Leave with a cut — transcript, B-roll, captions, graphics and sound,
            all editable.
          </p>
        </div>
        <Button onClick={() => videoInput.current?.click()}>
          <Plus aria-hidden className="h-4 w-4" />
          New project
        </Button>
      </div>

      <div className="mt-8 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <DropZone onFiles={acceptFiles} onBrowse={() => videoInput.current?.click()} />
        <PipelineCard />
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs text-danger"
        >
          <span>{error}</span>
          <Button variant="ghost" size="sm" onClick={refresh}>
            Retry
          </Button>
        </div>
      ) : null}

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="relative overflow-hidden rounded-xl border border-line/70 bg-panel/50 px-4 py-4"
            >
              <Icon aria-hidden className="absolute right-3.5 top-3.5 h-4 w-4 text-content-faint/60" />
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-content-faint">
                {stat.label}
              </p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight text-white">{stat.value}</p>
              <p className="mt-0.5 truncate text-[11px] text-content-faint">{stat.hint}</p>
            </div>
          )
        })}
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-white">Recent projects</h2>
            <p className="mt-0.5 text-xs text-content-muted">Pick up where you left off.</p>
          </div>
          <Link
            to="/library"
            className="inline-flex items-center gap-1 text-xs font-semibold text-content-muted transition hover:text-white"
          >
            Open library
            <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
          </Link>
        </div>

        {projects === null ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-56 animate-pulse rounded-xl border border-line/60 bg-panel/40" />
            ))}
          </div>
        ) : recent.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {recent.map((project) => (
              <ProjectCard key={project.id} project={project} onDelete={setDeleteTarget} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={FolderPlus}
            title="No projects yet"
            description="Your first project starts with a video. The transcript, edit plan and timeline will live here."
            action={
              <Button size="sm" onClick={() => videoInput.current?.click()}>
                Start a project
                <ArrowRight aria-hidden className="h-3.5 w-3.5" />
              </Button>
            }
          />
        )}
      </section>

      <input
        ref={videoInput}
        type="file"
        accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
        className="sr-only"
        aria-label="Choose a raw video"
        onChange={(event) => {
          acceptFiles(event.target.files)
          event.target.value = ''
        }}
      />

      {pending ? (
        <CreateProjectDialog
          videos={pending.videos}
          initialVoice={pending.voice}
          onClose={() => setPending(null)}
          onCreated={(project) => {
            setPending(null)
            navigate(`/project/${project.id}`)
            toast({
              title: 'Project created',
              description: `${project.name} is ready for the next step.`,
              variant: 'success',
            })
          }}
        />
      ) : null}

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
