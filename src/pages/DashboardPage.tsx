import { useRef } from 'react'
import { Link } from 'react-router-dom'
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
import { Button, EmptyState, useToast } from '@/components/ui'
import { DropZone } from '@/components/dashboard/DropZone'
import { PipelineCard } from '@/components/dashboard/PipelineCard'

const stats = [
  { label: 'Projects', value: '0', hint: 'No projects yet', icon: FolderKanban },
  { label: 'Exports', value: '0', hint: 'MP4 or WebM', icon: Film },
  { label: 'Storage', value: '0 B', hint: 'Browser quota', icon: HardDrive },
  { label: 'Styles', value: '8', hint: 'Built-in presets', icon: Palette },
]

export function DashboardPage() {
  const toast = useToast()
  const videoInput = useRef<HTMLInputElement>(null)
  const voiceInput = useRef<HTMLInputElement>(null)

  const phaseNote = (fileNames?: string[]) => {
    toast({
      title: 'Uploads arrive in Phase 3',
      description: fileNames?.length
        ? `${fileNames.length === 1 ? fileNames[0] : `${fileNames.length} files`} selected — ingest and IndexedDB storage are the next build step.`
        : 'Ingest, audio extraction and IndexedDB storage are the next build step.',
      variant: 'info',
    })
  }

  const pickedFiles = (files: FileList | null) =>
    phaseNote(files ? Array.from(files).map((file) => file.name) : undefined)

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
        <DropZone videoInput={videoInput} voiceInput={voiceInput} onFiles={phaseNote} />
        <PipelineCard />
      </div>

      {/* Stats */}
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
              <p className="mt-0.5 text-[11px] text-content-faint">{stat.hint}</p>
            </div>
          )
        })}
      </div>

      {/* Recent */}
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
      </section>

      <input
        ref={videoInput}
        type="file"
        accept="video/mp4,video/quicktime,video/webm"
        className="sr-only"
        aria-label="Choose a raw video"
        onChange={(event) => {
          pickedFiles(event.target.files)
          event.target.value = ''
        }}
      />
      <input
        ref={voiceInput}
        type="file"
        accept="audio/mpeg,audio/wav,audio/mp4,audio/x-m4a"
        className="sr-only"
        aria-label="Choose a voiceover file"
        onChange={(event) => {
          pickedFiles(event.target.files)
          event.target.value = ''
        }}
      />
    </div>
  )
}
