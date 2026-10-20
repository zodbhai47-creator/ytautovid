import { Captions, Settings2, Sparkles } from 'lucide-react'
import type { Project } from '@/types/timeline'
import type { StoredAsset } from '@/lib/db'
import { Card, CardBody, CardHeader, EmptyState } from '@/components/ui'
import { styleSummary } from '@/lib/stylePresets'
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
  const words = project.timeline?.words.length ?? 0

  const rows: [string, string][] = [
    ['Mode', project.mode === 'talking-head' ? 'Talking head' : 'Voiceover + footage'],
    ['Aspect', style.aspect],
    ['Style', style.name],
    ['Source files', String(assets.length)],
    ['Total duration', formatTime(duration)],
  ]

  return (
    <div className="space-y-4">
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
            words > 0 ? (
              <span className="font-mono text-[10px] text-content-faint">{words} words</span>
            ) : null
          }
        />
        <CardBody className="pt-0">
          {words > 0 ? (
            <p className="text-xs leading-relaxed text-content-muted">
              {project.timeline?.words.slice(0, 24).map((word) => word.text).join(' ')}…
            </p>
          ) : (
            <EmptyState
              compact
              icon={Captions}
              title="No transcript yet"
              description="Phase 4 extracts the voice track and runs Deepgram with word timestamps."
            />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader icon={Sparkles} title="Edit plan" />
        <CardBody className="pt-0">
          <EmptyState
            compact
            icon={Sparkles}
            title="No edit plan yet"
            description="The AI director creates beats, graphics, maps and chapter titles in Phase 5."
          />
        </CardBody>
      </Card>
    </div>
  )
}
