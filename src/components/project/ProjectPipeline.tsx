import { ListChecks, RotateCcw } from 'lucide-react'
import type { PipelineStep, Project } from '@/types/timeline'
import { Button, Card, CardBody, CardFooter, CardHeader, ProgressSteps, type ProgressStep } from '@/components/ui'
import { readIngest } from '@/lib/ingest'

const stepSeed: { id: PipelineStep; label: string; description: string }[] = [
  { id: 'ingest', label: 'Ingest', description: 'Duration, resolution, fps, codec and thumbnail.' },
  { id: 'audio', label: 'Audio extract', description: 'Mono 16 kHz Opus voice track.' },
  { id: 'transcribe', label: 'Transcribe', description: 'Deepgram nova-3 with word timestamps.' },
  { id: 'cuts', label: 'Cut list', description: 'Remove long silences and filler words.' },
  { id: 'director', label: 'AI director', description: 'Beats, graphics, maps, chapters and music.' },
  { id: 'search', label: 'Footage search', description: 'Eight sources, licence-filtered.' },
  { id: 'verify', label: 'Footage verify', description: 'Vision-check every downloaded shot.' },
  { id: 'assemble', label: 'Assemble', description: 'Build the HyperMotion timeline JSON.' },
  { id: 'validate', label: 'Validate', description: 'Rules, overlaps and licences.' },
]

export interface ProjectPipelineProps {
  project: Project
}

export function ProjectPipeline({ project }: ProjectPipelineProps) {
  const summary = readIngest(project)
  const steps: ProgressStep[] = stepSeed.map((step) => {
    const state = project.pipeline[step.id]
    return {
      id: step.id,
      label: step.label,
      description: step.description,
      status: state.status,
      meta:
        step.id === 'ingest' && state.status === 'done' && summary
          ? `${summary.fileCount} file${summary.fileCount === 1 ? '' : 's'} · ${summary.width}×${summary.height}`
          : undefined,
    }
  })
  const done = steps.filter((step) => step.status === 'done').length
  const failed = steps.some((step) => step.status === 'error')

  return (
    <Card className="flex flex-col">
      <CardHeader
        icon={ListChecks}
        title="Generation pipeline"
        description="Each step saves its output so a run can resume."
        action={
          <span className="rounded-full border border-line bg-void/50 px-2 py-1 font-mono text-[10px] text-content-faint">
            {done} / {steps.length}
          </span>
        }
      />
      <CardBody className="flex-1 pt-1">
        <ProgressSteps steps={steps} />
      </CardBody>
      <CardFooter>
        <p className="text-[11px] leading-relaxed text-content-faint">
          {failed
            ? 'A step failed. Retry once generation lands in Phase 4.'
            : summary
              ? 'Footage stored. Transcription is the next step.'
              : 'Waiting for media. Add a video to begin.'}
        </p>
        <Button variant="ghost" size="sm" disabled title="Available in Phase 4">
          <RotateCcw aria-hidden className="h-3.5 w-3.5" />
          Retry
        </Button>
      </CardFooter>
    </Card>
  )
}
