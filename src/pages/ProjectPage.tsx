import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, FolderX } from 'lucide-react'
import type { Project } from '@/types/timeline'
import { Button, ConfirmDialog, EmptyState, useToast } from '@/components/ui'
import { MediaPreviewModal } from '@/components/project/MediaPreviewModal'
import { ProjectDetails } from '@/components/project/ProjectDetails'
import { ProjectHeader } from '@/components/project/ProjectHeader'
import { ProjectMedia } from '@/components/project/ProjectMedia'
import { ProjectPipeline } from '@/components/project/ProjectPipeline'
import { ProjectPreview } from '@/components/project/ProjectPreview'
import {
  deleteProject,
  getProject,
  listAssets,
  saveProject,
  storageErrorMessage,
  type StoredAsset,
} from '@/lib/db'
import { addFiles, removeAsset } from '@/lib/ingest'
import { resetGeneration } from '@/lib/pipeline/run'
import { useProjectGeneration } from '@/hooks/useProjectGeneration'

export function ProjectPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [project, setProject] = useState<Project | null>(null)
  const [assets, setAssets] = useState<StoredAsset[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busyLabel, setBusyLabel] = useState<string | null>(null)
  const [removeTarget, setRemoveTarget] = useState<StoredAsset | null>(null)
  const [removeBusy, setRemoveBusy] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [preview, setPreview] = useState<StoredAsset | null>(null)
  const videoInput = useRef<HTMLInputElement>(null)
  const audioInput = useRef<HTMLInputElement>(null)
  const { generating, progress, generate } = useProjectGeneration(project, assets, setProject, setAssets)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setLoadError(null)
    Promise.all([getProject(id), listAssets(id)])
      .then(([found, media]) => {
        if (!alive) return
        setProject(found)
        setAssets(media)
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

  const applyMediaChange = async (nextProject: Project, nextAssets: StoredAsset[]) => {
    if (nextProject.timeline || nextProject.status === 'ready') {
      const reset = await resetGeneration(nextProject)
      setProject(reset)
      setAssets(await listAssets(reset.id))
      return
    }
    setProject(nextProject)
    setAssets(nextAssets)
  }

  const handleAdd = async (files: FileList | null) => {
    if (!files || !project) return
    const list = Array.from(files)
    if (list.length === 0) return
    setBusyLabel('Preparing…')
    try {
      const result = await addFiles(project, list, setBusyLabel)
      await applyMediaChange(result.project, result.assets)
      toast({
        title: 'Media added',
        description: `${list.length} file${list.length === 1 ? '' : 's'} added to this project.`,
        variant: 'success',
      })
    } catch (cause) {
      toast({
        title: 'Could not add media',
        description: cause instanceof Error ? cause.message : 'Try again with an MP4, MOV or WebM file.',
        variant: 'error',
      })
    } finally {
      setBusyLabel(null)
    }
  }

  const handleRename = async (name: string): Promise<boolean> => {
    if (!project) return false
    try {
      const next: Project = { ...project, name, updatedAt: Date.now() }
      await saveProject(next)
      setProject(next)
      toast({ title: 'Project renamed', variant: 'success' })
      return true
    } catch (cause) {
      toast({
        title: 'Could not rename project',
        description: storageErrorMessage(cause),
        variant: 'error',
      })
      return false
    }
  }

  const confirmRemove = async () => {
    if (!project || !removeTarget) return
    setRemoveBusy(true)
    try {
      const result = await removeAsset(project, removeTarget.id)
      await applyMediaChange(result.project, result.assets)
      setRemoveTarget(null)
      if (preview?.id === removeTarget.id) setPreview(null)
      toast({ title: 'File removed', description: 'It was deleted from this browser.', variant: 'success' })
    } catch (cause) {
      toast({ title: 'Could not remove file', description: storageErrorMessage(cause), variant: 'error' })
    } finally {
      setRemoveBusy(false)
    }
  }

  const confirmDelete = async () => {
    if (!project) return
    setDeleteBusy(true)
    try {
      await deleteProject(project.id)
      toast({ title: 'Project deleted', description: `${project.name} was removed.`, variant: 'success' })
      navigate('/')
    } catch (cause) {
      toast({ title: 'Could not delete project', description: storageErrorMessage(cause), variant: 'error' })
      setDeleteBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-8 lg:py-10">
        <div className="h-4 w-24 animate-pulse rounded bg-panel-alt" />
        <div className="mt-5 h-8 w-64 animate-pulse rounded bg-panel-alt" />
        <div className="mt-7 grid items-start gap-5 xl:grid-cols-[1.6fr_1fr]">
          <div className="h-80 animate-pulse rounded-xl border border-line/60 bg-panel/40" />
          <div className="h-64 animate-pulse rounded-xl border border-line/60 bg-panel/40" />
        </div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8">
        <EmptyState
          icon={FolderX}
          title="Project not found"
          description={
            loadError ??
            'This project is not stored in this browser. It may have been deleted, or you opened AutoEdit Studio in a different browser profile.'
          }
          action={
            <Button onClick={() => navigate('/')}>
              <ArrowLeft aria-hidden className="h-4 w-4" />
              Back to dashboard
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-8 lg:py-10">
      <ProjectHeader
        project={project}
        assetCount={assets.filter((asset) => !asset.derived).length}
        generating={generating}
        onRename={handleRename}
        onGenerate={() => void generate()}
        onDelete={() => setDeleteOpen(true)}
      />

      <div className="mt-7 grid items-start gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-5">
          <ProjectMedia
            assets={assets.filter((asset) => !asset.derived)}
            busyLabel={busyLabel}
            onAddVideo={() => videoInput.current?.click()}
            onAddAudio={() => audioInput.current?.click()}
            onPreview={setPreview}
            onRemove={setRemoveTarget}
          />
          <ProjectPreview project={project} />
          <ProjectPipeline
            project={project}
            generating={generating}
            progress={progress}
            onRetry={() => void generate()}
          />
        </div>

        <ProjectDetails project={project} assets={assets} />
      </div>

      <input
        ref={videoInput}
        type="file"
        accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
        multiple
        className="sr-only"
        aria-label="Add footage"
        onChange={(event) => {
          void handleAdd(event.target.files)
          event.target.value = ''
        }}
      />
      <input
        ref={audioInput}
        type="file"
        accept="audio/mpeg,audio/wav,audio/mp4,audio/ogg,.mp3,.wav,.m4a,.ogg"
        multiple
        className="sr-only"
        aria-label="Add audio"
        onChange={(event) => {
          void handleAdd(event.target.files)
          event.target.value = ''
        }}
      />

      <MediaPreviewModal key={preview?.id ?? 'none'} preview={preview} onClose={() => setPreview(null)} />

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove this file?"
        description={removeTarget ? `"${removeTarget.name}" will be deleted from this browser.` : ''}
        confirmLabel="Remove file"
        loading={removeBusy}
        onConfirm={confirmRemove}
        onCancel={() => setRemoveTarget(null)}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this project?"
        description={`"${project.name}" and its uploaded files will be removed from this browser.`}
        confirmLabel="Delete project"
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  )
}
