import { Film, Shapes } from 'lucide-react'
import type { Project, Timeline } from '@/types/timeline'
import type { TimelineMedia } from '@/hooks/useTimelineMedia'
import type { TrackRow } from '@/lib/editor/trackConfig'
import { isVideoItem, type VisualItem } from '@/lib/editor/timelineOps'
import { useEditorStore } from '@/stores/editorStore'
import { cn, formatTime } from '@/lib/utils'

interface TimelineClipProps {
  project: Project
  timeline: Timeline
  media: TimelineMedia
  row: TrackRow
  item: VisualItem
  pps: number
  selected: boolean
  hidden: boolean
}

function clipTitle(project: Project, media: TimelineMedia, item: VisualItem): string {
  if (isVideoItem(item)) {
    const asset = project.assets.find((entry) => entry.id === item.assetId)
    return media.stored[item.assetId]?.name ?? asset?.credit?.title ?? asset?.id ?? 'Media clip'
  }
  if ('template' in item) {
    const value = item.props.text ?? item.props.title ?? item.props.label
    return typeof value === 'string' && value.trim() ? value : item.template
  }
  return item.highlight[0]?.name ?? item.projection
}

export function TimelineClip({ project, timeline, media, row, item, pps, selected, hidden }: TimelineClipProps) {
  const width = Math.max(5, (item.end - item.start) * pps)
  const asset = isVideoItem(item) ? project.assets.find((entry) => entry.id === item.assetId) : undefined
  const thumb =
    isVideoItem(item) && asset
      ? media.stored[asset.id]?.thumbnail ??
        asset.posterUrl ??
        (asset.kind === 'image' ? media.urls[asset.id] : undefined)
      : undefined
  const title = clipTitle(project, media, item)
  const graphicAccent =
    'template' in item && typeof item.props.accent === 'string' ? item.props.accent : undefined

  return (
    <div
      data-clip-id={item.id}
      role="button"
      tabIndex={0}
      aria-label={`${row.label} clip ${title} from ${formatTime(item.start)} to ${formatTime(item.end)}`}
      aria-pressed={selected}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          useEditorStore.getState().select([item.id], event.shiftKey)
        }
      }}
      className={cn(
        'group absolute top-[3px] h-[28px] overflow-hidden rounded-[5px] border text-left shadow-sm transition-[box-shadow]',
        row.clip,
        selected ? 'z-10 border-accent ring-2 ring-accent/70' : 'hover:border-white/40',
        hidden && 'opacity-35',
      )}
      style={{
        left: item.start * pps,
        width,
        backgroundImage: thumb
          ? `linear-gradient(90deg, ${graphicAccent ?? '#0b0b11'}22, rgba(8,8,14,0.55)), url("${thumb}")`
          : undefined,
        backgroundRepeat: 'repeat-x',
        backgroundSize: 'auto 100%',
      }}
      title={`${title} · ${formatTime(item.start)} → ${formatTime(item.end)}`}
    >
      {!thumb && asset?.kind === 'video' ? (
        <Film className="pointer-events-none absolute right-1 top-1 h-3 w-3 text-white/35" aria-hidden />
      ) : null}
      {'template' in item ? (
        <Shapes className="pointer-events-none absolute right-1 top-1 h-3 w-3 text-white/35" aria-hidden />
      ) : null}
      {!isVideoItem(item) && 'projection' in item ? (
        <span className="pointer-events-none absolute right-1 top-1 text-[7px] font-bold uppercase tracking-wide text-white/40">
          {item.projection}
        </span>
      ) : null}
      <span className="pointer-events-none absolute inset-x-0 bottom-0 top-0 flex items-center bg-gradient-to-r from-black/60 via-black/20 to-transparent px-2 pr-6">
        <span className="truncate text-[9px] font-bold leading-tight text-white/90">{title}</span>
        {width > 100 ? (
          <span className="ml-auto shrink-0 pl-2 font-mono text-[8px] text-white/45">{formatTime(item.end - item.start)}</span>
        ) : null}
      </span>
      {!timeline.trackState?.[row.key]?.locked ? (
        <>
          <span
            data-handle="left"
            aria-hidden
            className="absolute inset-y-0 left-0 z-20 w-1.5 cursor-ew-resize bg-white/0 opacity-0 transition group-hover:bg-white/25 group-hover:opacity-100"
          />
          <span
            data-handle="right"
            aria-hidden
            className="absolute inset-y-0 right-0 z-20 w-1.5 cursor-ew-resize bg-white/0 opacity-0 transition group-hover:bg-white/25 group-hover:opacity-100"
          />
        </>
      ) : null}
    </div>
  )
}
