import { Trash2 } from 'lucide-react'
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

  const setBackground = (value: GraphicItem['background']) => {
    useEditorStore.getState().updateItem(item.id, (draft) => {
      if ('background' in draft) draft.background = value
    })
  }

  const setOpacity = (value: number) => {
    useEditorStore.getState().updateItem(item.id, (draft) => {
      if ('backgroundOpacity' in draft) draft.backgroundOpacity = value
    }, { mergeKey: `background-opacity:${item.id}` })
  }

  const background = item.background ?? 'filled'
  const opacity = item.backgroundOpacity ?? 1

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

      <InspectorSection title="Background">
        <div className="grid grid-cols-3 gap-1.5">
          {(['filled', 'transparent', 'none'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setBackground(value)}
              className={
                background === value
                  ? 'rounded-md border border-accent/60 bg-accent/15 px-2 py-1.5 text-[10px] font-bold capitalize text-accent-soft'
                  : 'rounded-md border border-line bg-panel-alt px-2 py-1.5 text-[10px] font-semibold capitalize text-content-muted hover:border-accent/35 hover:text-content'
              }
            >
              {value}
            </button>
          ))}
        </div>
        <label className="mt-2 block">
          <span className="mb-1 flex items-center justify-between text-[9px] font-semibold text-content-faint">
            <span>Opacity</span>
            <span className="font-mono">{Math.round(opacity * 100)}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={opacity}
            onChange={(event) => setOpacity(Number(event.target.value))}
            className="h-1.5 w-full accent-fuchsia-400"
          />
        </label>
        <button
          type="button"
          onClick={() => useEditorStore.getState().deleteSelected(false)}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-danger/30 bg-danger/10 px-2 py-1.5 text-[10px] font-bold text-danger transition hover:bg-danger/20"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
          Delete graphic
        </button>
      </InspectorSection>
    </>
  )
}
