import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Clapperboard, Loader2 } from 'lucide-react'
import type { Project } from '@/types/timeline'
import { Button, EmptyState } from '@/components/ui'
import { EditorWorkspace } from '@/components/editor/EditorWorkspace'
import { getProject, storageErrorMessage } from '@/lib/db'
import { useEditorStore } from '@/stores/editorStore'

export function EditorPage() {
  const { id = '' } = useParams<{ id: string }>()
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setLoadError(null)
    setProject(null)
    getProject(id)
      .then((found) => {
        if (!alive) return
        if (found?.timeline) useEditorStore.getState().hydrate(found)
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

  if (loading) {
    return (
      <main className="flex h-dvh items-center justify-center gap-2 bg-void text-xs text-content-faint">
        <Loader2 className="h-4 w-4 animate-spin text-accent-soft" aria-hidden />
        Loading the edit suite…
      </main>
    )
  }

  if (!project) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-void px-5 py-16">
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
      </main>
    )
  }

  if (!project.timeline) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-void px-5 py-16">
        <EmptyState
          icon={Clapperboard}
          title="No timeline to edit yet"
          description="Generate a first draft on the project page. The advanced editor opens as soon as the timeline exists."
          action={
            <Link to={`/project/${project.id}`}>
              <Button>Open project</Button>
            </Link>
          }
        />
      </main>
    )
  }

  return <EditorWorkspace />
}
