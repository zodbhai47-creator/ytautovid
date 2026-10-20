import type { GraphicItem } from '@/types/timeline'
import { useEditorStore } from '@/stores/editorStore'
import { formatTime } from '@/lib/utils'
import { ColorField, InspectorSection, NumberField, TextAreaField } from './InspectorParts'

const ANIM_IN: GraphicItem['animIn'][] = ['none', 'fade', 'slide-up', 'slide-left', 'wipe', 'type']
const ANIM_OUT: GraphicItem['animOut'][] = ['none', 'fade', 'slide-down', 'wipe']

function isColorKey(key: string, value: string): boolean {
  return /color|accent/i.test(key) || /^#[0-9a-f]{3,8}$/i.test(value)
}

export function GraphicInspector({ item }: { item: GraphicItem }) {
  const updateProp = (key: string, value: string | number | string[]) => {
    useEditorStore.getState().updateItem(item.id, (draft) => {
      if ('props' in draft) draft.props[key] = value
    }, { mergeKey: `graphic:${item.id}:${key}` })
  }

  const updateBox = (key: 'x' | 'y' | 'w' | 'h', value: number) => {
    useEditorStore.getState().updateItem(item.id, (draft) => {
      if ('box' in draft) draft.box[key] = value
    }, { mergeKey: `box:${item.id}:${key}` })
  }

  const setAnim = (key: 'animIn' | 'animOut', value: string) => {
    useEditorStore.getState().updateItem(item.id, (draft) => {
      if (key === 'animIn' && 'animIn' in draft) draft.animIn = value as GraphicItem['animIn']
      if (key === 'animOut' && 'animOut' in draft) draft.animOut = value as GraphicItem['animOut']
    })
  }

  return (
    <>
      <InspectorSection title="Graphic">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded bg-fuchsia-500/15 px-1.5 py-0.5 text-[9px] font-bold capitalize text-fuchsia-200">
            {item.template.replace(/([A-Z])/g, ' $1')}
          </span>
          <span className="font-mono text-[9px] text-content-faint">
            {formatTime(item.start)} → {formatTime(item.end)}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <label className="block">
            <span className="mb-1 block text-[9px] font-semibold text-content-faint">Animate in</span>
            <select
              value={item.animIn}
              onChange={(event) => setAnim('animIn', event.target.value)}
              className="h-8 w-full rounded-md border border-line bg-panel-alt px-1.5 text-[10px] text-content outline-none focus:border-accent/50"
            >
              {ANIM_IN.map((value) => <option key={value} value={value}>{value.replace(/-/g, ' ')}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[9px] font-semibold text-content-faint">Animate out</span>
            <select
              value={item.animOut}
              onChange={(event) => setAnim('animOut', event.target.value)}
              className="h-8 w-full rounded-md border border-line bg-panel-alt px-1.5 text-[10px] text-content outline-none focus:border-accent/50"
            >
              {ANIM_OUT.map((value) => <option key={value} value={value}>{value.replace(/-/g, ' ')}</option>)}
            </select>
          </label>
        </div>
      </InspectorSection>

      <InspectorSection title="Box">
        <div className="grid grid-cols-4 gap-1.5">
          {(['x', 'y', 'w', 'h'] as const).map((key) => (
            <NumberField
              key={key}
              label={key.toUpperCase()}
              value={item.box[key]}
              min={key === 'w' || key === 'h' ? 0.02 : 0}
              max={1}
              step={0.01}
              onChange={(value) => updateBox(key, value)}
            />
          ))}
        </div>
        <p className="mt-1.5 text-[9px] text-content-faint">Drag the box or its handles directly on the player.</p>
      </InspectorSection>

      <InspectorSection title="Content & colors">
        <div className="space-y-2">
          {Object.entries(item.props).map(([key, value]) => {
            if (Array.isArray(value)) {
              return (
                <TextAreaField
                  key={key}
                  label={`${key} (one item per line)`}
                  value={value.join('\n')}
                  rows={Math.min(6, Math.max(2, value.length))}
                  onChange={(next) => updateProp(key, next.split('\n'))}
                />
              )
            }
            if (typeof value === 'number') {
              return (
                <NumberField key={key} label={key} value={value} step={1} onChange={(next) => updateProp(key, next)} />
              )
            }
            if (isColorKey(key, value)) {
              return <ColorField key={key} label={key} value={value} onChange={(next) => updateProp(key, next)} />
            }
            return (
              <TextAreaField
                key={key}
                label={key}
                value={value}
                rows={value.length > 44 ? 3 : 2}
                onChange={(next) => updateProp(key, next)}
              />
            )
          })}
          {Object.keys(item.props).length === 0 ? (
            <p className="text-[10px] text-content-faint">This template has no editable properties.</p>
          ) : null}
        </div>
      </InspectorSection>
    </>
  )
}
