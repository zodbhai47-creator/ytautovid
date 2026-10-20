import { useEffect, useRef, useState } from 'react'
import { Captions, Scissors, SlidersHorizontal, Split, Trash2 } from 'lucide-react'
import type { CaptionTrack, Project, Timeline } from '@/types/timeline'
import { captionText } from '@/lib/editor/captionsOps'
import { useEditorStore } from '@/stores/editorStore'
import { Toggle } from '@/components/ui'
import { formatTime } from '@/lib/utils'
import { PanelEmpty, PanelTitle } from './PanelParts'

type CaptionGroup = CaptionTrack['groups'][number]

function CaptionRow({
  timeline,
  group,
  canMerge,
}: {
  timeline: Timeline
  group: CaptionGroup
  canMerge: boolean
}) {
  const text = captionText(timeline, group)
  const [value, setValue] = useState(text)
  const editing = useRef(false)

  useEffect(() => {
    if (!editing.current) setValue(text)
  }, [text])

  const commit = () => {
    editing.current = false
    const trimmed = value.trim()
    if (trimmed && trimmed !== text) useEditorStore.getState().editCaption(group.id, trimmed)
    else setValue(text)
  }

  return (
    <div className="rounded-lg border border-line/80 bg-panel-alt/55 p-2">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="font-mono text-[9px] text-amber-300/80">
          {formatTime(group.start)} → {formatTime(group.end)}
        </span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => useEditorStore.getState().splitCaption(group.id)}
            aria-label="Split caption group"
            title="Split group"
            className="rounded p-1 text-content-faint transition hover:bg-white/5 hover:text-white"
          >
            <Split className="h-3 w-3" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => useEditorStore.getState().mergeCaption(group.id)}
            disabled={!canMerge}
            aria-label="Merge with next caption group"
            title="Merge with next"
            className="rounded p-1 text-content-faint transition hover:bg-white/5 hover:text-white disabled:opacity-30"
          >
            <Scissors className="h-3 w-3" aria-hidden />
          </button>
        </div>
      </div>
      <textarea
        value={value}
        onFocus={() => {
          editing.current = true
        }}
        onChange={(event) => setValue(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            event.currentTarget.blur()
          }
        }}
        rows={2}
        className="w-full resize-none rounded-md border border-line bg-void/50 px-2 py-1.5 text-[11px] leading-relaxed text-content outline-none transition focus:border-accent/50 focus:ring-1 focus:ring-accent/30"
        aria-label={`Caption text at ${formatTime(group.start)}`}
      />
    </div>
  )
}

interface CaptionsPanelProps {
  project: Project
  timeline: Timeline
  onOpenCustomize: () => void
}

export function CaptionsPanel({ timeline, onOpenCustomize }: CaptionsPanelProps) {
  const groups = timeline.captions.groups
  return (
    <div>
      <PanelTitle
        title="Captions"
        detail="Edit the spoken text inline. Timings are redistributed across the group's word range."
        action={
          <button
            type="button"
            onClick={onOpenCustomize}
            className="flex h-7 shrink-0 items-center gap-1 rounded-md border border-accent/40 bg-accent/10 px-2 text-[10px] font-bold text-accent-soft hover:bg-accent/20"
          >
            <SlidersHorizontal className="h-3 w-3" aria-hidden />
            Everything
          </button>
        }
      />
      <Toggle
        label="Show captions"
        checked={timeline.captions.enabled}
        onChange={(checked) => {
          useEditorStore.getState().updateTimeline((draft) => {
            draft.captions.enabled = checked
          })
        }}
        className="mb-3 rounded-lg border border-line/80 bg-panel-alt/50 px-3 py-2"
      />
      {groups.length === 0 ? (
        <PanelEmpty
          icon={<Captions className="h-4 w-4" />}
          title="No caption groups"
          detail="Generate a timeline to create captions from the transcript."
        />
      ) : (
        <div className="space-y-1.5">
          {groups.map((group, index) => (
            <CaptionRow key={group.id} timeline={timeline} group={group} canMerge={index < groups.length - 1} />
          ))}
        </div>
      )}
      <p className="mt-3 flex items-center gap-1 text-[10px] text-content-faint">
        <Trash2 className="h-3 w-3" aria-hidden />
        Captions use the transcript word grid, so editing never loses timeline sync.
      </p>
    </div>
  )
}
