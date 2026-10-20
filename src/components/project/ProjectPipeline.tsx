import { ListChecks, Sparkles } from 'lucide-react'
import type { PipelineStep, Project } from '@/types/timeline'
import { Button, Card, CardBody, CardFooter, CardHeader, ProgressSteps, type ProgressStep } from '@/components/ui'
import { readIngest } from '@/lib/ingest'
import { readCuts, readDirector, readSearch, readVerify } from '@/lib/pipeline/read'

const stepSeed: { id: PipelineStep; label: string; description: string }[] = [
  { id: 'ingest', label: 'Ingest', description: 'Duration, resolution and thumbnail saved locally.' },
  { id: 'audio', label: 'Audio extract', description: 'Mono 16 kHz WAV from the spoken source.' },
  { id: 'transcribe', label: 'Transcribe', description: 'Deepgram nova-3 with word timestamps, sent browser → Deepgram.' },
  { id: 'cuts', label: 'Cut list', description: 'Remove long silences and filler words, rewrite the voice track.' },
  { id: 'director', label: 'AI director', description: 'Beat plan through the Opus → Sonnet → Haiku → Gemini cascade.' },
  { id: 'search', label: 'Footage search', description: 'Three specific queries per beat across eight sources.' },
  { id: 'verify', label: 'Footage verify', description: 'Vision-check the top six thumbnails against each sentence.' },
  { id: 'assemble', label: 'Assemble', description: 'Build the HyperMotion timeline JSON and captions.' },
  { id: 'validate', label: 'Validate', description: 'Clip lengths, overlaps, credits and the 60s repeat window.' },
]

function readRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function stepMeta(project: Project, id: PipelineStep): string | undefined {
  const data = readRecord(project.pipeline[id].data)
  if (!data) return undefined
  if (id === 'audio' && typeof data.duration === 'number') return `${Math.round(data.duration)}s`
  if (id === 'transcribe') {
    const transcript = readRecord(data)
    return Array.isArray(transcript?.words) ? `${transcript.words.length} words` : undefined
  }
  if (id === 'cuts') {
    const cuts = readCuts(project)
    if (cuts?.skipped) return 'skipped · full voice track'
    const removed = cuts ? (cuts.removed >= 1 ? String(Math.round(cuts.removed)) : cuts.removed.toFixed(1)) : '0'
    return cuts ? `${cuts.segments.length} spans · −${removed}s` : undefined
  }
  if (id === 'director') {
    const director = readDirector(project)
    return director ? `${director.plan.beats.length} beats` : undefined
  }
  if (id === 'search') {
    const search = readSearch(project)
    const count = search?.beats.reduce((sum, beat) => sum + beat.candidates.length, 0) ?? 0
    return search ? `${count} candidates` : undefined
  }
  if (id === 'verify') {
    const verify = readVerify(project)
    return verify ? `${verify.verified} verified` : undefined
  }
  if (id === 'assemble') {
    const timeline = project.timeline
    if (!timeline) return undefined
    const clips = timeline.tracks.find((track) => track.type === 'broll')?.items.length ?? 0
    const graphics = timeline.tracks.find((track) => track.type === 'graphics')?.items.length ?? 0
    const maps = timeline.tracks.find((track) => track.type === 'maps')?.items.length ?? 0
    return `${clips} clips · ${graphics} graphics · ${maps} maps`
  }
  if (id === 'validate' && typeof data.ok === 'boolean') return data.ok ? 'passed' : 'failed'
  return undefined
}

export interface ProjectPipelineProps {
  project: Project
  generating?: boolean
  progress?: string | null
  onRetry: () => void
}

export function ProjectPipeline({ project, generating = false, progress, onRetry }: ProjectPipelineProps) {
  const summary = readIngest(project)
  const steps: ProgressStep[] = stepSeed.map((step) => {
    const state = project.pipeline[step.id]
    return {
      id: step.id,
      label: step.label,
      description:
        step.id === 'cuts' && project.mode === 'voiceover'
          ? 'Skipped in voiceover mode; the full voice track is the timing master.'
          : step.description,
      status: state.status,
      meta:
        step.id === 'ingest' && state.status === 'done' && summary
          ? `${summary.fileCount} file${summary.fileCount === 1 ? '' : 's'} · ${
              summary.width > 0 ? `${summary.width}×${summary.height}` : `${Math.round(summary.duration)}s audio`
            }`
          : stepMeta(project, step.id),
    }
  })
  const done = steps.filter((step) => step.status === 'done').length
  const failed = stepSeed.find((step) => project.pipeline[step.id].status === 'error')
  const error = failed ? project.pipeline[failed.id].error : undefined
  const canGenerate = Boolean(summary) && !generating

  return (
    <Card className="flex flex-col">
      <CardHeader
        icon={ListChecks}
        title="Generation pipeline"
        description="Each completed step is saved, so a run resumes where it stopped."
        action={
          <span className="rounded-full border border-line bg-void/50 px-2 py-1 font-mono text-[10px] text-content-faint">
            {done} / {steps.length}
          </span>
        }
      />
      <CardBody className="flex-1 pt-1">
        <ProgressSteps steps={steps} />
      </CardBody>
      <CardFooter className="flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
        <p className="min-w-0 flex-1 text-[11px] leading-relaxed text-content-faint">
          {error
            ? error
            : generating
              ? progress ?? 'Working…'
              : project.timeline
                ? 'Draft ready. Regenerate to rerun the full pipeline from audio.'
                : summary
                  ? 'Ready to transcribe, plan and cut the first draft.'
                  : 'Waiting for media. Add a video to begin.'}
        </p>
        <Button variant="secondary" size="sm" onClick={onRetry} disabled={!canGenerate} isLoading={generating}>
          <Sparkles aria-hidden className="h-3.5 w-3.5" />
          {failed ? 'Retry' : project.timeline ? 'Regenerate' : 'Generate'}
        </Button>
      </CardFooter>
    </Card>
  )
}
