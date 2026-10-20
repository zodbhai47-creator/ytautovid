import type { Transition, VideoItem } from '@/types/timeline'
import { isVideoItem } from '@/lib/editor/timelineOps'
import { useEditorStore } from '@/stores/editorStore'
import { NumberField } from './InspectorParts'

const KINDS: Transition['kind'][] = [
  'cut',
  'fade',
  'dip-black',
  'dip-white',
  'slide-left',
  'slide-up',
  'whip',
  'zoom-through',
  'wipe',
  'blur',
]

function TransitionField({ item, side }: { item: VideoItem; side: 'in' | 'out' }) {
  const value = side === 'in' ? item.transitionIn : item.transitionOut
  const set = (kind: Transition['kind'] | 'none') => {
    useEditorStore.getState().updateItem(item.id, (draft) => {
      if (!isVideoItem(draft)) return
      if (kind === 'none') {
        if (side === 'in') draft.transitionIn = undefined
        else draft.transitionOut = undefined
      } else {
        const next: Transition = { kind, dur: kind === 'cut' ? 0 : Math.max(0.2, value?.dur ?? 0.4) }
        if (side === 'in') draft.transitionIn = next
        else draft.transitionOut = next
      }
    }, { mergeKey: `transition:${item.id}:${side}` })
  }

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[9px] font-semibold text-content-faint">{side === 'in' ? 'Transition in' : 'Transition out'}</span>
      </div>
      <div className="grid grid-cols-[1fr_78px] gap-1.5">
        <select
          value={value?.kind ?? 'none'}
          onChange={(event) => set(event.target.value as Transition['kind'] | 'none')}
          className="h-8 w-full rounded-md border border-line bg-panel-alt px-1.5 text-[10px] capitalize text-content outline-none focus:border-accent/50"
          aria-label={`Transition ${side}`}
        >
          <option value="none">None</option>
          {KINDS.map((kind) => <option key={kind} value={kind}>{kind.replace(/-/g, ' ')}</option>)}
        </select>
        <NumberField
          label="Dur"
          value={value?.dur ?? 0}
          min={0}
          max={2}
          step={0.05}
          suffix="s"
          onChange={(dur) => {
            useEditorStore.getState().updateItem(item.id, (draft) => {
              if (!isVideoItem(draft)) return
              const target = side === 'in' ? draft.transitionIn : draft.transitionOut
              if (target) target.dur = dur
            }, { mergeKey: `transition-dur:${item.id}:${side}` })
          }}
        />
      </div>
    </div>
  )
}

export function TransitionEditor({ item }: { item: VideoItem }) {
  return (
    <div className="space-y-2">
      <TransitionField item={item} side="in" />
      <TransitionField item={item} side="out" />
    </div>
  )
}
