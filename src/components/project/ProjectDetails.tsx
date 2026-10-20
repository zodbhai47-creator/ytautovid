import { Captions, Settings2, Sparkles } from 'lucide-react'
import type { Project } from '@/types/timeline'
import type { StoredAsset } from '@/lib/db'
import { Card, CardBody, CardHeader, EmptyState } from '@/components/ui'
import { styleSummary } from '@/lib/stylePresets'
import { readDirector, readTranscript } from '@/lib/pipeline/read'
import { formatTime } from '@/lib/utils'

export interface ProjectDetailsProps {
  project: Project
  assets: StoredAsset[]
}

export function ProjectDetails({ project, assets }: ProjectDetailsProps) {
  const style = styleSummary(project.styleId)
  const videos = assets.filter((asset) => asset.kind === 'video')
  const duration = (videos.length > 0 ? videos : assets).reduce(
    (total, asset) => total + (asset.duration ?? 0),
    0,
  )
  const transcript = readTranscript(project)
  const director = readDirector(project)
  const words = project.timeline?.words ?? transcript?.words ?? []
  const beats = director?.plan.beats ?? []

  const rows: [string, string][] = [
    ['Mode', project.mode === 'talking-head' ? 'Talking head' : 'Voiceover + footage'],
    ['Aspect', style.aspect],
    ['Style', style.name],
    ['Source files', String(assets.filter((asset) => !asset.derived).length)],
    ['Total duration', formatTime(duration)],
  ]

  return (
    <div className="min-w-0 space-y-4">
      <Card>
        <CardHeader icon={Settings2} title="Project setup" description="Chosen at creation; editable later." />
        <CardBody>
          <dl className="space-y-2.5">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-3">
                <dt className="text-[11px] text-content-faint">{label}</dt>
                <dd className="max-w-[60%] truncate text-right text-xs font-semibold text-content">{value}</dd>
              </div>
            ))}
          </dl>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          icon={Captions}
          title="Transcript"
          action={
            words.length > 0 ? (
              <span className="font-mono text-[10px] text-content-faint">{words.length} words</span>
            ) : null
          }
        />
        <CardBody className="pt-0">
          {words.length > 0 ? (
            <p className="text-xs leading-relaxed text-content-muted">
              {words.slice(0, 32).map((word) => word.text).join(' ')}…
            </p>
          ) : (
            <EmptyState
              compact
              icon={Captions}
              title="No transcript yet"
              description="Generate the project to extract voice and run Deepgram with word timestamps."
            />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          icon={Sparkles}
          title="Edit plan"
          action={
            beats.length > 0 ? (
              <span className="font-mono text-[10px] text-content-faint">{beats.length} beats</span>
            ) : null
          }
        />
        <CardBody className="pt-0">
          {beats.length > 0 ? (
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold text-content">{director?.plan.title}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-content-faint">{director?.plan.summary}</p>
              </div>
              <ol className="space-y-2">
                {beats.slice(0, 4).map((beat) => (
                  <li key={beat.id} className="flex gap-2 border-t border-line/50 pt-2 first:border-0 first:pt-0">
                    <span className="shrink-0 font-mono text-[9px] text-accent-soft">
                      {beat.start.toFixed(1)}s
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] text-content-muted">{beat.narration}</p>
                      <p className="mt-0.5 truncate text-[10px] text-content-faint">{beat.queries[0]}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <EmptyState
              compact
              icon={Sparkles}
              title="No edit plan yet"
              description="The AI director creates exact-match beats and three footage queries per beat."
            />
          )}
        </CardBody>
      </Card>
    </div>
  )
}
