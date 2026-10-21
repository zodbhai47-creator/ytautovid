import { MousePointer2, SlidersHorizontal, Trash2 } from 'lucide-react'
import type { Project, Timeline, VideoItem } from '@/types/timeline'
import { findItem, isVideoItem, itemsOf } from '@/lib/editor/timelineOps'
import { useEditorStore } from '@/stores/editorStore'
import { formatTime } from '@/lib/utils'
import { VideoInspector } from './inspector/VideoInspector'
import { GraphicInspector } from './inspector/GraphicInspector'
import { MapInspector } from './inspector/MapInspector'

interface InspectorProps {
  project: Project
  timeline: Timeline
  onReplace: (item: VideoItem) => void
}

export function Inspector({ project, timeline, onReplace }: InspectorProps) {
  const selected = useEditorStore((state) => state.selected)
  const ref = selected[0] ? findItem(timeline, selected[0]) : null
  const item = ref?.item

  return (
    <aside className="flex w-[310px] shrink-0 flex-col border-l border-line/70 bg-panel/75">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-line/60 px-3.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-accent-soft" aria-hidden />
          <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-content">Inspector</span>
          {selected.length > 1 ? (
            <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[9px] font-bold text-accent-soft">
              {selected.length}
            </span>
          ) : null}
        </div>
        {item ? (
          <button
            type="button"
            onClick={() => useEditorStore.getState().deleteSelected(false)}
            title="Delete selected clip (Del)"
            aria-label="Delete selected clip"
            className="rounded p-1 text-content-faint transition hover:bg-danger/15 hover:text-danger"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
          </button>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {!ref || !item ? (
          <EmptyInspector project={project} timeline={timeline} />
        ) : (
          <>
            {selected.length > 1 ? (
              <p className="border-b border-accent/20 bg-accent/10 px-3.5 py-2 text-[9px] leading-relaxed text-accent-soft">
                Editing the first of {selected.length} selected clips. Move, trim, duplicate and delete act on the
                whole selection.
              </p>
            ) : null}
            {isVideoItem(item) ? (
              <VideoInspector project={project} item={item} trackType={ref.track.type} onReplace={onReplace} />
            ) : 'template' in item ? (
              <GraphicInspector item={item} />
            ) : (
              <MapInspector item={item} />
            )}
          </>
        )}
      </div>
    </aside>
  )
}

function EmptyInspector({ project, timeline }: { project: Project; timeline: Timeline }) {
  const clips = timeline.tracks.reduce((total, track) => total + itemsOf(track).length, 0)
  return (
    <div className="px-4 py-5">
      <div className="rounded-xl border border-dashed border-line/80 bg-panel-alt/35 px-4 py-5 text-center">
        <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent-soft">
          <MousePointer2 className="h-4 w-4" aria-hidden />
        </div>
        <p className="text-xs font-bold text-content">Select a clip</p>
        <p className="mt-1 text-[10px] leading-relaxed text-content-faint">
          Click a clip on the timeline or its box on the player to edit transform, motion, transitions and credits.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-1.5">
        {[
          ['Duration', formatTime(timeline.duration)],
          ['Clips', String(clips)],
          ['Captions', String(timeline.captions.groups.length)],
          ['Assets', String(project.assets.length)],
          ['Aspect', timeline.aspect],
          ['Frame rate', `${timeline.fps} fps`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-md border border-line/60 bg-panel-alt/35 px-2 py-1.5">
            <p className="text-[8px] uppercase tracking-wide text-content-faint">{label}</p>
            <p className="mt-0.5 font-mono text-[10px] text-content">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-lg border border-line/60 bg-panel-alt/35 p-3">
        <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-content-muted">Shortcuts</p>
        <dl className="mt-2 space-y-1.5 text-[10px] text-content-faint">
          {[
            ['Space / J K L', 'Playback'],
            ['S', 'Split at playhead'],
            ['Del / Shift+Del', 'Delete / ripple delete'],
            ['Ctrl+D', 'Duplicate'],
            ['Ctrl+C / V', 'Copy / paste at playhead'],
            ['Ctrl+Z / Shift+Z', 'Undo / redo'],
            ['N', 'Toggle snapping'],
            ['Ctrl+wheel', 'Zoom timeline'],
          ].map(([keys, action]) => (
            <div key={keys} className="flex items-center justify-between gap-2">
              <dt className="rounded border border-line bg-void/40 px-1 py-0.5 font-mono text-[8px] text-content-muted">{keys}</dt>
              <dd className="text-right">{action}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
