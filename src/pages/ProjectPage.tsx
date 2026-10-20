import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Captions,
  Clapperboard,
  Film,
  ListChecks,
  Play,
  RotateCcw,
  Settings2,
  Sparkles,
  Wand2,
} from 'lucide-react'
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
  ProgressSteps,
  useToast,
  type ProgressStep,
} from '@/components/ui'

const stepSeed = [
  { id: 'ingest', label: 'Ingest', description: 'Duration, resolution, fps, codec and thumbnail.' },
  { id: 'audio', label: 'Audio extract', description: 'Mono 16 kHz Opus voice track.' },
  { id: 'transcribe', label: 'Transcribe', description: 'Deepgram nova-3 with word timestamps.' },
  { id: 'cuts', label: 'Cut list', description: 'Remove long silences and filler words.' },
  { id: 'director', label: 'AI director', description: 'Beats, graphics, maps, chapters and music.' },
  { id: 'search', label: 'Footage search', description: 'Eight sources, licence-filtered.' },
  { id: 'verify', label: 'Footage verify', description: 'Vision check against each spoken line.' },
  { id: 'assemble', label: 'Assemble', description: 'Build the HyperMotion timeline.' },
  { id: 'validate', label: 'Validate', description: 'Schema, pacing and licence rules.' },
]

const steps: ProgressStep[] = stepSeed.map((step) => ({ ...step, status: 'todo' as const }))

export function ProjectPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const toast = useToast()

  const notReady = () =>
    toast({
      title: 'Generation arrives in Phase 8',
      description: 'The pipeline, provider layer and renderer are built in the phases before it.',
    })

  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 py-6 sm:px-8 lg:py-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-content-muted transition hover:text-white"
      >
        <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
        Dashboard
      </Link>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel/60 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-content-muted">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Draft
            </span>
            <span className="font-mono text-[10px] text-content-faint">
              {id ? `ID ${id.slice(0, 10)}` : 'local project'}
            </span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">Untitled project</h1>
          <p className="mt-1 text-sm text-content-muted">
            The pipeline has not run yet. Add media, then generate the first cut.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => navigate(`/editor/${id ?? 'new'}`)}>
            <Clapperboard aria-hidden className="h-4 w-4" />
            Open editor
          </Button>
          <Button onClick={notReady}>
            <Sparkles aria-hidden className="h-4 w-4" />
            Generate
          </Button>
        </div>
      </div>

      <div className="mt-7 grid items-start gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader
            icon={ListChecks}
            title="Generation pipeline"
            description="Each step saves its output, so a failure never restarts the run."
            action={
              <span className="rounded-full border border-line bg-void/50 px-2 py-1 font-mono text-[10px] text-content-faint">
                0 / 9
              </span>
            }
          />
          <CardBody className="pt-1">
            <ProgressSteps steps={steps} />
          </CardBody>
          <CardFooter>
            <p className="text-[11px] text-content-faint">Waiting for media.</p>
            <Button size="sm" variant="secondary" onClick={notReady} disabled>
              <RotateCcw aria-hidden className="h-3.5 w-3.5" />
              Retry from step 1
            </Button>
          </CardFooter>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader
              icon={Film}
              title="Source"
              action={
                <Button size="sm" variant="ghost" onClick={notReady}>
                  <Settings2 aria-hidden className="h-3.5 w-3.5" />
                  Replace
                </Button>
              }
            />
            <CardBody className="pt-0">
              <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg border border-line/70 bg-void checker">
                <div className="relative flex flex-col items-center gap-2 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-panel/90 text-content-faint">
                    <Play aria-hidden className="h-4 w-4" />
                  </span>
                  <p className="text-xs font-semibold text-content">No media ingested</p>
                  <p className="max-w-[180px] text-[10px] leading-relaxed text-content-faint">
                    Upload a raw video on the dashboard to start this project.
                  </p>
                </div>
                <span className="absolute left-2.5 top-2.5 rounded border border-line/70 bg-black/50 px-1.5 py-0.5 font-mono text-[9px] text-content-faint">
                  16:9 · auto
                </span>
              </div>

              <dl className="mt-3.5 space-y-2 text-[11px]">
                {[
                  ['Mode', 'Auto-detect'],
                  ['Aspect', 'From source'],
                  ['Style', 'Documentary Clean'],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <dt className="text-content-faint">{label}</dt>
                    <dd className="font-semibold text-content-muted">{value}</dd>
                  </div>
                ))}
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader icon={Captions} title="Transcript" description="Word-level timings after cuts." />
            <CardBody className="pt-0">
              <EmptyState
                compact
                icon={Captions}
                title="No transcript yet"
                description="Runs in step 3, after the audio track is extracted."
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader icon={Wand2} title="Edit plan" description="Beats, graphics, maps and music." />
            <CardBody className="pt-0">
              <EmptyState
                compact
                icon={Wand2}
                title="No plan yet"
                description="The AI director writes this in step 5."
              />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  )
}
