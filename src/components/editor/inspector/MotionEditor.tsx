import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type { Ease, Motion, VideoItem } from '@/types/timeline'
import { isVideoItem } from '@/lib/editor/timelineOps'
import { useEditorStore } from '@/stores/editorStore'
import { InspectorButton, NumberField } from './InspectorParts'

const KINDS: { value: Motion['kind']; label: string }[] = [
  { value: 'punchIn', label: 'Punch in' },
  { value: 'zoom', label: 'Zoom' },
  { value: 'pan', label: 'Pan' },
  { value: 'shake', label: 'Shake' },
  { value: 'dutch', label: 'Dutch' },
]

const EASES: Ease[] = ['linear', 'easeOutCubic', 'easeInOutCubic', 'easeOutExpo']

function defaultMotion(kind: Motion['kind']): Motion {
  if (kind === 'punchIn') return { kind, at: 0.5, scale: 1.15, dur: 0.45 }
  if (kind === 'zoom') return { kind, from: 1, to: 1.08, ease: 'easeOutCubic' }
  if (kind === 'pan') return { kind, from: { x: 0, y: 0 }, to: { x: 2, y: 0 }, ease: 'easeInOutCubic' }
  if (kind === 'shake') return { kind, at: 0, dur: 0.5, amp: 0.6 }
  return { kind, angle: 2 }
}

function setPath(motion: Motion, path: string, value: number | string) {
  const parts = path.split('.')
  let target = motion as unknown as Record<string, unknown>
  for (const part of parts.slice(0, -1)) target = target[part] as Record<string, unknown>
  target[parts[parts.length - 1]!] = value
}

export function MotionEditor({ item }: { item: VideoItem }) {
  const [kind, setKind] = useState<Motion['kind']>('punchIn')

  const update = (index: number, path: string, value: number | string) => {
    useEditorStore.getState().updateItem(
      item.id,
      (draft) => {
        if (!isVideoItem(draft)) return
        const current = draft.motion[index]
        if (current) setPath(current, path, value)
      },
      { mergeKey: `motion:${item.id}:${index}:${path}` },
    )
  }

  const remove = (index: number) => {
    useEditorStore.getState().updateItem(item.id, (draft) => {
      if (isVideoItem(draft)) draft.motion.splice(index, 1)
    })
  }

  const add = () => {
    useEditorStore.getState().updateItem(item.id, (draft) => {
      if (isVideoItem(draft)) draft.motion.push(defaultMotion(kind))
    })
  }

  return (
    <div>
      <div className="space-y-2">
        {item.motion.length === 0 ? (
          <p className="rounded-md border border-dashed border-line/70 px-2 py-2 text-[10px] text-content-faint">
            No camera motion. Add a punch-in, drift, pan, shake or dutch angle.
          </p>
        ) : null}
        {item.motion.map((motion, index) => (
          <div key={`${motion.kind}-${index}`} className="rounded-lg border border-line/70 bg-panel-alt/45 p-2">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10px] font-bold capitalize text-content">{motion.kind}</span>
              <button
                type="button"
                onClick={() => remove(index)}
                aria-label={`Remove ${motion.kind} motion`}
                className="rounded p-0.5 text-content-faint hover:bg-danger/10 hover:text-danger"
              >
                <Trash2 className="h-3 w-3" aria-hidden />
              </button>
            </div>

            {motion.kind === 'punchIn' ? (
              <div className="grid grid-cols-3 gap-1.5">
                <NumberField label="At" value={motion.at} min={0} step={0.05} suffix="s" onChange={(v) => update(index, 'at', v)} />
                <NumberField label="Scale" value={motion.scale} min={1} max={2.5} step={0.01} onChange={(v) => update(index, 'scale', v)} />
                <NumberField label="Dur" value={motion.dur} min={0.1} max={3} step={0.05} suffix="s" onChange={(v) => update(index, 'dur', v)} />
              </div>
            ) : null}

            {motion.kind === 'zoom' ? (
              <div className="grid grid-cols-2 gap-1.5">
                <NumberField label="From" value={motion.from} min={0.5} max={3} step={0.01} onChange={(v) => update(index, 'from', v)} />
                <NumberField label="To" value={motion.to} min={0.5} max={3} step={0.01} onChange={(v) => update(index, 'to', v)} />
                <label className="col-span-2 block">
                  <span className="mb-1 block text-[9px] font-semibold text-content-faint">Ease</span>
                  <select
                    value={motion.ease}
                    onChange={(event) => update(index, 'ease', event.target.value)}
                    className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50"
                  >
                    {EASES.map((ease) => <option key={ease} value={ease}>{ease}</option>)}
                  </select>
                </label>
              </div>
            ) : null}

            {motion.kind === 'pan' ? (
              <div className="grid grid-cols-4 gap-1.5">
                <NumberField label="From X" value={motion.from.x} step={0.1} suffix="%" onChange={(v) => update(index, 'from.x', v)} />
                <NumberField label="From Y" value={motion.from.y} step={0.1} suffix="%" onChange={(v) => update(index, 'from.y', v)} />
                <NumberField label="To X" value={motion.to.x} step={0.1} suffix="%" onChange={(v) => update(index, 'to.x', v)} />
                <NumberField label="To Y" value={motion.to.y} step={0.1} suffix="%" onChange={(v) => update(index, 'to.y', v)} />
                <label className="col-span-4 block">
                  <span className="mb-1 block text-[9px] font-semibold text-content-faint">Ease</span>
                  <select
                    value={motion.ease}
                    onChange={(event) => update(index, 'ease', event.target.value)}
                    className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50"
                  >
                    {EASES.map((ease) => <option key={ease} value={ease}>{ease}</option>)}
                  </select>
                </label>
              </div>
            ) : null}

            {motion.kind === 'shake' ? (
              <div className="grid grid-cols-3 gap-1.5">
                <NumberField label="At" value={motion.at} min={0} step={0.05} suffix="s" onChange={(v) => update(index, 'at', v)} />
                <NumberField label="Dur" value={motion.dur} min={0.1} max={3} step={0.05} suffix="s" onChange={(v) => update(index, 'dur', v)} />
                <NumberField label="Amp" value={motion.amp} min={0} max={4} step={0.05} onChange={(v) => update(index, 'amp', v)} />
              </div>
            ) : null}

            {motion.kind === 'dutch' ? (
              <NumberField label="Angle" value={motion.angle} min={-30} max={30} step={0.5} suffix="°" onChange={(v) => update(index, 'angle', v)} />
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-2 flex items-center gap-1.5">
        <select
          value={kind}
          onChange={(event) => setKind(event.target.value as Motion['kind'])}
          aria-label="Motion type"
          className="h-7 min-w-0 flex-1 rounded-md border border-line bg-panel-alt px-1.5 text-[10px] text-content outline-none focus:border-accent/50"
        >
          {KINDS.map((entry) => <option key={entry.value} value={entry.value}>{entry.label}</option>)}
        </select>
        <InspectorButton onClick={add}>
          <Plus className="h-3 w-3" aria-hidden /> Add motion
        </InspectorButton>
      </div>
    </div>
  )
}
