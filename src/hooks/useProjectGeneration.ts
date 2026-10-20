import { useState } from 'react'
import type { Project } from '@/types/timeline'
import type { StoredAsset } from '@/lib/db'
import { getProject, listAssets } from '@/lib/db'
import { useToast } from '@/components/ui'
import { generationComplete, resetGeneration, runGeneration } from '@/lib/pipeline/run'

export interface ProjectGeneration {
  generating: boolean
  progress: string | null
  generate: () => Promise<void>
}

/** Owns the debounced Generate button, pipeline progress and error recovery. */
export function useProjectGeneration(
  project: Project | null,
  assets: StoredAsset[],
  setProject: (project: Project) => void,
  setAssets: (assets: StoredAsset[]) => void,
): ProjectGeneration {
  const toast = useToast()
  const [generating, setGenerating] = useState(false)
  const [progress, setProgress] = useState<string | null>(null)

  const generate = async () => {
    if (!project || generating) return
    setGenerating(true)
    setProgress('Starting generation…')

    try {
      let startProject = project
      let startAssets = assets
      if (generationComplete(project)) {
        startProject = await resetGeneration(project)
        startAssets = await listAssets(project.id)
        setProject(startProject)
        setAssets(startAssets)
      }

      const result = await runGeneration(startProject, startAssets, {
        onProgress: setProgress,
        onProject: setProject,
      })
      setProject(result.project)
      setAssets(result.assets)
      toast({
        title: 'Draft ready',
        description: result.project.timeline
          ? `${Math.round(result.project.timeline.duration * 10) / 10}s timeline with ${result.project.timeline.captions.groups.length} caption cards.`
          : 'The generation pipeline finished.',
        variant: 'success',
      })
    } catch (cause) {
      const saved = await getProject(project.id).catch(() => null)
      if (saved) {
        setProject(saved)
        setAssets(await listAssets(project.id).catch(() => assets))
      }
      toast({
        title: 'Generation stopped',
        description:
          cause instanceof Error ? cause.message : 'Open the pipeline card to see where it stopped.',
        variant: 'error',
      })
    } finally {
      setGenerating(false)
      setProgress(null)
    }
  }

  return { generating, progress, generate }
}
