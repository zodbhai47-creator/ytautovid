import type { Rect, VideoItem } from '@/types/timeline'
import { isVideoItem } from '@/lib/editor/timelineOps'
import { useEditorStore } from '@/stores/editorStore'
import { NumberField } from './InspectorParts'

const DEFAULT_FROM: Rect = { x: 0, y: 0, w: 1, h: 1 }
const DEFAULT_TO: Rect = { x: 0.06, y: 0.05, w: 0.88, h: 0.9 }

export function KenBurnsEditor({ item }: { item: VideoItem }) {
  const enabled = Boolean(item.kenBurns)
  const from = item.kenBurns?.from ?? DEFAULT_FROM
  const to = item.kenBurns?.to ?? DEFAULT_TO

  const setEnabled = (next: boolean) => {
    useEditorStore.getState().updateItem(item.id, (draft) => {
      if (!isVideoItem(draft)) return
      draft.kenBurns = next ? { from: { ...DEFAULT_FROM }, to: { ...DEFAULT_TO } } : undefined
    })
  }

  const setRect = (which: 'from' | 'to', key: keyof Rect, value: number) => {
    useEditorStore.getState().updateItem(item.id, (draft) => {
      if (!isVideoItem(draft) || !draft.kenBurns) return
      draft.kenBurns[which][key] = value
    }, { mergeKey: `ken:${item.id}:${which}:${key}` })
  }

  return (
    <div>
      <label className="mb-2 flex cursor-pointer items-center justify-between gap-2 rounded-md border border-line/70 bg-panel-alt/40 px-2 py-1.5">
        <span className="text-[10px] font-semibold text-content">Enable Ken Burns</span>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
          className="h-3.5 w-3.5 accent-[#a855f7]"
        />
      </label>
      {enabled ? (
        <div className="space-y-2">
          <div>
            <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.12em] text-content-faint">From</p>
            <div className="grid grid-cols-4 gap-1">
              {(['x', 'y', 'w', 'h'] as const).map((key) => (
                <NumberField key={key} label={key.toUpperCase()} value={from[key]} min={key === 'w' || key === 'h' ? 0.05 : -1} max={2} step={0.01} onChange={(value) => setRect('from', key, value)} />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.12em] text-content-faint">To</p>
            <div className="grid grid-cols-4 gap-1">
              {(['x', 'y', 'w', 'h'] as const).map((key) => (
                <NumberField key={key} label={key.toUpperCase()} value={to[key]} min={key === 'w' || key === 'h' ? 0.05 : -1} max={2} step={0.01} onChange={(value) => setRect('to', key, value)} />
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
