import { Link } from 'react-router-dom'
import { Clapperboard, Film, Sparkles } from 'lucide-react'
import type { Project } from '@/types/timeline'
import { Button, Card, CardBody, CardHeader, EmptyState } from '@/components/ui'
import { TimelinePreview } from '@/components/preview/TimelinePreview'
import { readDirector } from '@/lib/pipeline/read'
import { formatTime } from '@/lib/utils'

export interface ProjectPreviewProps {
  project: Project
}

export function ProjectPreview({ project }: ProjectPreviewProps) {
  const timeline = project.timeline
  const director = readDirector(project)
  const broll = timeline?.tracks.find((track) => track.type === 'broll')?.items.length ?? 0
  const graphics = timeline?.tracks.find((track) => track.type === 'graphics')?.items.length ?? 0
  const maps = timeline?.tracks.find((track) => track.type === 'maps')?.items.length ?? 0
  const captions = timeline?.captions.groups.length ?? 0

  return (
    <Card>
      <CardHeader
        icon={Film}
        title="Draft preview"
        description="Rendered from the saved HyperMotion timeline."
        action={
          timeline ? (
            <span className="rounded-full border border-success/30 bg-success/10 px-2 py-1 font-mono text-[10px] text-success">
              READY
            </span>
          ) : null
        }
      />
      <CardBody className="pt-1">
        {timeline ? (
          <div className="space-y-3">
            <TimelinePreview project={project} timeline={timeline} />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-content-faint">
              <span className="font-mono">{formatTime(timeline.duration)}</span>
              <span>{director?.plan.beats.length ?? 0} beats</span>
              <span>{broll} b-roll clips</span>
              <span>{graphics} graphics</span>
              <span>{maps} maps</span>
              <span>{captions} captions</span>
              <span>{timeline.aspect}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="min-w-0 flex-1 truncate text-[10px] text-content-faint">
                {director?.plan.summary || director?.plan.title || 'Your generated draft is ready to inspect.'}
              </p>
              <Link to={`/editor/${project.id}`}>
                <Button size="sm" variant="secondary">
                  <Clapperboard aria-hidden className="h-3.5 w-3.5" />
                  Open in editor
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <EmptyState
            compact
            icon={Sparkles}
            title="No draft yet"
            description="Generate the project to transcribe the voice, plan beats and cut a first timeline."
          />
        )}
      </CardBody>
    </Card>
  )
}
