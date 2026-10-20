import { Clapperboard, Wand2 } from 'lucide-react'
import { Card, CardBody, CardHeader } from '@/components/ui'

const pipeline = [
  ['01', 'Ingest', 'Read duration, fps and codec'],
  ['02', 'Audio', 'Extract mono 16 kHz voice'],
  ['03', 'Transcribe', 'Word-level timestamps'],
  ['04', 'Cut list', 'Remove silences and fillers'],
  ['05', 'Director', 'Plan exact-match beats'],
  ['06', 'Search', 'Query eight free sources'],
  ['07', 'Verify', 'Score shots against the sentence'],
  ['08', 'Assemble', 'Build the HyperMotion timeline'],
  ['09', 'Validate', 'Clip lengths, overlaps and repeats'],
] as const

export function PipelineCard() {
  return (
    <Card className="flex flex-col">
      <CardHeader
        icon={Wand2}
        title="The pipeline"
        description="Nine resumable steps from raw file to final cut."
        action={
          <span className="rounded-full border border-line bg-void/50 px-2 py-1 font-mono text-[10px] text-content-faint">
            9 steps
          </span>
        }
      />
      <CardBody className="flex-1 pt-0">
        <ol className="space-y-0">
          {pipeline.map(([number, label, description], index) => (
            <li key={number} className="relative flex gap-3 pb-2.5 last:pb-0">
              {index < pipeline.length - 1 ? (
                <span
                  aria-hidden
                  className="absolute left-[10px] top-6 h-[calc(100%-1rem)] w-px bg-line/70"
                />
              ) : null}
              <span className="relative z-10 mt-0.5 flex h-[21px] w-[21px] shrink-0 items-center justify-center rounded-full border border-line bg-panel-alt font-mono text-[9px] text-content-faint">
                {number}
              </span>
              <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
                <p className="text-xs font-semibold text-content">{label}</p>
                <p className="hidden truncate text-[10px] text-content-faint sm:block">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </CardBody>
      <div className="flex items-start gap-2.5 border-t border-line/70 px-5 py-3.5">
        <Clapperboard aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-soft" />
        <p className="text-[11px] leading-relaxed text-content-faint">
          Every step saves its output. If a provider fails, retry that step — not the whole run.
        </p>
      </div>
    </Card>
  )
}
