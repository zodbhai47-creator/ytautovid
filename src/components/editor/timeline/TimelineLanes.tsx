import { Music, Sparkles } from 'lucide-react'
import type { Project, Timeline } from '@/types/timeline'
import type { TimelineMedia } from '@/hooks/useTimelineMedia'
import type { TrackRow } from '@/lib/editor/trackConfig'
import { itemsOf, type VisualTrackType } from '@/lib/editor/timelineOps'
import { captionText } from '@/lib/editor/captionsOps'
import { cn, formatTime } from '@/lib/utils'
import { TimelineClip } from './TimelineClip'
import { TimelineWaveform } from './TimelineWaveform'

interface TimelineLanesProps {
  project: Project
  timeline: Timeline
  media: TimelineMedia
  row: TrackRow
  pps: number
  selected: string[]
  onCaptionClick: (id: string) => void
}

function audioName(project: Project, media: TimelineMedia, assetId: string | undefined): string {
  if (!assetId) return 'Missing audio'
  const asset = project.assets.find((entry) => entry.id === assetId)
  return media.stored[assetId]?.name ?? asset?.credit?.title ?? 'Audio'
}

function AudioBlock({
  label,
  left,
  width,
  peaks,
  tone,
  detail,
}: {
  label: string
  left: number
  width: number
  peaks: number[] | undefined
  tone: string
  detail?: string
}) {
  return (
    <div
      className={cn('absolute inset-y-[3px] overflow-hidden rounded-[5px] border', tone)}
      style={{ left, width: Math.max(4, width) }}
      title={`${label}${detail ? ` · ${detail}` : ''}`}
    >
      <TimelineWaveform peaks={peaks} color="currentColor" className="absolute inset-0 opacity-60" />
      <span className="relative z-10 flex h-full items-center gap-1 px-1.5">
        <span className="truncate text-[9px] font-bold text-white/85">{label}</span>
        {detail ? <span className="ml-auto shrink-0 font-mono text-[8px] text-white/45">{detail}</span> : null}
      </span>
    </div>
  )
}

export function TimelineLanes({ project, timeline, media, row, pps, selected, onCaptionClick }: TimelineLanesProps) {
  const state = timeline.trackState?.[row.key]
  const hidden = Boolean(state?.hidden)
  const muted = Boolean(state?.muted)
  const visual = row.kind === 'visual' ? timeline.tracks.find((track) => track.type === row.key) : undefined
  const trackType = visual?.type as VisualTrackType | undefined

  return (
    <div
      data-track-id={row.kind === 'visual' ? trackType : row.key}
      className={cn('relative h-[34px] border-b border-line/40', hidden && 'bg-white/[0.01]')}
    >
      {visual
        ? itemsOf(visual).map((item) => (
            <TimelineClip
              key={item.id}
              project={project}
              timeline={timeline}
              media={media}
              row={row}
              item={item}
              pps={pps}
              selected={selected.includes(item.id)}
              hidden={hidden}
            />
          ))
        : null}

      {row.kind === 'caption'
        ? timeline.captions.groups.map((group) => (
            <button
              key={group.id}
              type="button"
              data-caption-id={group.id}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation()
                onCaptionClick(group.id)
              }}
              title={captionText(timeline, group)}
              className={cn(
                'absolute top-[5px] h-[24px] overflow-hidden rounded border border-amber-400/35 bg-amber-500/15 px-1.5 text-left text-[8px] text-amber-100/80 transition hover:border-amber-300/60 hover:bg-amber-500/25',
                hidden && 'opacity-35',
              )}
              style={{ left: group.start * pps, width: Math.max(3, (group.end - group.start) * pps) }}
            >
              <span className="block truncate font-semibold">{captionText(timeline, group)}</span>
            </button>
          ))
        : null}

      {row.key === 'voice' ? (
        <div className={cn(muted && 'opacity-35')}>
          <AudioBlock
            label="Voice master"
            left={0}
            width={timeline.duration * pps}
            peaks={media.peaks[timeline.audio.voice.assetId]}
            tone="border-accent/40 bg-accent/20 text-accent-soft"
            detail={`${timeline.audio.voice.gainDb} dB`}
          />
        </div>
      ) : null}

      {row.key === 'music' ? (
        timeline.audio.music ? (
          <div className={cn(muted && 'opacity-35')}>
            <AudioBlock
              label={audioName(project, media, timeline.audio.music.assetId)}
              left={0}
              width={Math.min(timeline.duration, project.assets.find((asset) => asset.id === timeline.audio.music?.assetId)?.duration ?? timeline.duration) * pps}
              peaks={media.peaks[timeline.audio.music.assetId]}
              tone="border-indigo-400/40 bg-indigo-500/20 text-indigo-300"
              detail={`${timeline.audio.music.gainDb} dB`}
            />
          </div>
        ) : (
          <span className="absolute left-2 top-2 text-[9px] text-content-faint">No music bed</span>
        )
      ) : null}

      {row.key === 'sfx' ? (
        <div className={cn(muted && 'opacity-35')}>
          {timeline.audio.sfx.map((cue) => {
            const asset = project.assets.find((entry) => entry.id === cue.assetId)
            const length = Math.max(0.4, asset?.duration ?? 1.2)
            return (
              <div key={cue.id} className="absolute inset-y-[5px]" style={{ left: cue.at * pps, width: Math.max(18, length * pps) }}>
                <AudioBlock
                  label={audioName(project, media, cue.assetId)}
                  left={0}
                  width={Math.max(18, length * pps)}
                  peaks={media.peaks[cue.assetId]}
                  tone="border-rose-400/40 bg-rose-500/20 text-rose-300"
                />
              </div>
            )
          })}
        </div>
      ) : null}

      {row.kind === 'audio' ? (
        <span className="pointer-events-none absolute right-1.5 top-1.5 text-[8px] text-white/25">
          {formatTime(timeline.duration)}
        </span>
      ) : null}
      {row.kind === 'visual' && !visual ? (
        <span className="absolute left-2 top-2 text-[9px] text-content-faint">No {row.label.toLowerCase()} track</span>
      ) : null}
      {row.key === 'music' && !timeline.audio.music ? (
        <Music className="pointer-events-none absolute right-2 top-2 h-3 w-3 text-white/15" aria-hidden />
      ) : null}
      {row.key === 'sfx' && timeline.audio.sfx.length === 0 ? (
        <Sparkles className="pointer-events-none absolute right-2 top-2 h-3 w-3 text-white/15" aria-hidden />
      ) : null}
    </div>
  )
}
