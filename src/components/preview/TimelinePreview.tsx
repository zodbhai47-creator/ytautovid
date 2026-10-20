import { useEffect, useMemo } from 'react'
import type { Project, Timeline } from '@/types/timeline'
import { Player } from '@/components/Player'
import { useAssetUrls } from '@/hooks/useAssetUrls'
import { PreviewSource } from '@/lib/hm/previewSource'

export interface TimelinePreviewProps {
  project: Project
  timeline: Timeline
  className?: string
}

/** Adapts a stored project to the shared HyperMotion canvas player. */
export function TimelinePreview({ project, timeline, className }: TimelinePreviewProps) {
  const { urls } = useAssetUrls(project)
  const sources = useMemo(
    () => new PreviewSource(project.assets, timeline, urls),
    [project.assets, timeline, urls],
  )

  useEffect(() => () => sources.destroy(), [sources])

  return (
    <Player
      timeline={timeline}
      sources={sources}
      audioUrl={urls[timeline.audio.voice.assetId]}
      className={className}
    />
  )
}
