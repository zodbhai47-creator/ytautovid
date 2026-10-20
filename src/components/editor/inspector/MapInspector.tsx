import { Plus, Trash2 } from 'lucide-react'
import type { MapItem } from '@/types/timeline'
import { useEditorStore } from '@/stores/editorStore'
import { formatTime } from '@/lib/utils'
import { ColorField, InspectorButton, InspectorSection, NumberField } from './InspectorParts'

type Camera = MapItem['camera'][number]
type Highlight = MapItem['highlight'][number]
type Pin = MapItem['pins'][number]
type Route = MapItem['routes'][number]

function removeAt<T>(values: T[], index: number): void {
  values.splice(index, 1)
}

export function MapInspector({ item }: { item: MapItem }) {
  const length = Math.max(0.5, item.end - item.start)
  const update = (mutate: (draft: MapItem) => void, mergeKey?: string) => {
    useEditorStore.getState().updateItem(item.id, (draft) => {
      if ('camera' in draft) mutate(draft)
    }, mergeKey ? { mergeKey } : undefined)
  }

  const setCamera = (index: number, patch: Partial<Camera>) => {
    update((draft) => {
      const current = draft.camera[index]
      if (current) draft.camera[index] = { ...current, ...patch }
    }, `map-camera:${item.id}:${index}`)
  }

  const setHighlight = (index: number, patch: Partial<Highlight>) => {
    update((draft) => {
      const current = draft.highlight[index]
      if (current) draft.highlight[index] = { ...current, ...patch }
    }, `map-highlight:${item.id}:${index}`)
  }

  const setPin = (index: number, patch: Partial<Pin>) => {
    update((draft) => {
      const current = draft.pins[index]
      if (current) draft.pins[index] = { ...current, ...patch }
    }, `map-pin:${item.id}:${index}`)
  }

  const setRoute = (index: number, patch: Partial<Route>) => {
    update((draft) => {
      const current = draft.routes[index]
      if (current) draft.routes[index] = { ...current, ...patch }
    }, `map-route:${item.id}:${index}`)
  }

  return (
    <>
      <InspectorSection title="Map">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[9px] text-content-faint">
            {formatTime(item.start)} → {formatTime(item.end)}
          </span>
          <span className="text-[9px] text-content-faint">local time 0–{length.toFixed(1)}s</span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <label className="block">
            <span className="mb-1 block text-[9px] font-semibold text-content-faint">Projection</span>
            <select
              value={item.projection}
              onChange={(event) => update((draft) => { draft.projection = event.target.value as MapItem['projection'] })}
              className="h-8 w-full rounded-md border border-line bg-panel-alt px-1.5 text-[10px] text-content outline-none focus:border-accent/50"
            >
              <option value="naturalEarth">Natural Earth</option>
              <option value="mercator">Mercator</option>
              <option value="globe">Globe</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[9px] font-semibold text-content-faint">Theme</span>
            <select
              value={item.theme}
              onChange={(event) => update((draft) => { draft.theme = event.target.value as MapItem['theme'] })}
              className="h-8 w-full rounded-md border border-line bg-panel-alt px-1.5 text-[10px] text-content outline-none focus:border-accent/50"
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
              <option value="parchment">Parchment</option>
            </select>
          </label>
        </div>
      </InspectorSection>

      <InspectorSection
        title="Camera keyframes"
        action={
          <InspectorButton
            onClick={() => update((draft) => {
              const last = draft.camera[draft.camera.length - 1]
              draft.camera.push({
                t: Math.min(length, (last?.t ?? 0) + 1),
                center: last?.center ? [...last.center] : [8, 22],
                zoom: last?.zoom ?? 1.4,
              })
            })}
          >
            <Plus className="h-3 w-3" aria-hidden /> Add
          </InspectorButton>
        }
      >
        <div className="space-y-1.5">
          {item.camera.map((keyframe, index) => (
            <div key={index} className="rounded-md border border-line/70 bg-panel-alt/45 p-1.5">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[9px] font-bold text-sky-300">Key {index + 1}</span>
                <button type="button" onClick={() => update((draft) => removeAt(draft.camera, index))} aria-label="Remove camera keyframe" className="rounded p-0.5 text-content-faint hover:text-danger">
                  <Trash2 className="h-3 w-3" aria-hidden />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1">
                <NumberField label="Time" value={keyframe.t} min={0} max={length} step={0.1} suffix="s" onChange={(v) => setCamera(index, { t: v })} />
                <NumberField label="Lng" value={keyframe.center[0]} min={-180} max={180} step={0.5} onChange={(v) => setCamera(index, { center: [v, keyframe.center[1]] })} />
                <NumberField label="Lat" value={keyframe.center[1]} min={-90} max={90} step={0.5} onChange={(v) => setCamera(index, { center: [keyframe.center[0], v] })} />
                <NumberField label="Zoom" value={keyframe.zoom} min={0.5} max={8} step={0.1} onChange={(v) => setCamera(index, { zoom: v })} />
              </div>
            </div>
          ))}
          {item.camera.length === 0 ? <p className="text-[10px] text-content-faint">No camera keys. The map uses the world view.</p> : null}
        </div>
      </InspectorSection>

      <InspectorSection
        title="Highlights"
        action={
          <InspectorButton
            onClick={() => update((draft) => {
              draft.highlight.push({ name: 'United States of America', color: '#a855f7', at: 0.4 })
            })}
          >
            <Plus className="h-3 w-3" aria-hidden /> Add
          </InspectorButton>
        }
      >
        <div className="space-y-1.5">
          {item.highlight.map((highlight, index) => (
            <div key={index} className="rounded-md border border-line/70 bg-panel-alt/45 p-1.5">
              <div className="flex items-end gap-1">
                <label className="min-w-0 flex-1">
                  <span className="mb-1 block text-[9px] font-semibold text-content-faint">Country</span>
                  <input
                    value={highlight.name}
                    onChange={(event) => setHighlight(index, { name: event.target.value })}
                    className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50"
                  />
                </label>
                <div className="w-[54px]">
                  <NumberField label="At" value={highlight.at} min={0} max={length} step={0.1} suffix="s" onChange={(v) => setHighlight(index, { at: v })} />
                </div>
                <button type="button" onClick={() => update((draft) => removeAt(draft.highlight, index))} aria-label="Remove highlight" className="mb-1 rounded p-1 text-content-faint hover:text-danger">
                  <Trash2 className="h-3 w-3" aria-hidden />
                </button>
              </div>
              <div className="mt-1.5">
                <ColorField label="Color" value={highlight.color} onChange={(color) => setHighlight(index, { color })} />
              </div>
            </div>
          ))}
          {item.highlight.length === 0 ? <p className="text-[10px] text-content-faint">No country highlights.</p> : null}
        </div>
      </InspectorSection>

      <InspectorSection
        title="Pins"
        action={
          <InspectorButton onClick={() => update((draft) => {
            draft.pins.push({ lng: 0, lat: 20, label: 'New pin', at: 0.6 })
          })}>
            <Plus className="h-3 w-3" aria-hidden /> Add
          </InspectorButton>
        }
      >
        <div className="space-y-1.5">
          {item.pins.map((pin, index) => (
            <div key={index} className="rounded-md border border-line/70 bg-panel-alt/45 p-1.5">
              <div className="flex items-end gap-1">
                <label className="min-w-0 flex-1">
                  <span className="mb-1 block text-[9px] font-semibold text-content-faint">Label</span>
                  <input
                    value={pin.label}
                    onChange={(event) => setPin(index, { label: event.target.value })}
                    className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50"
                  />
                </label>
                <button type="button" onClick={() => update((draft) => removeAt(draft.pins, index))} aria-label="Remove pin" className="mb-1 rounded p-1 text-content-faint hover:text-danger">
                  <Trash2 className="h-3 w-3" aria-hidden />
                </button>
              </div>
              <div className="mt-1 grid grid-cols-3 gap-1">
                <NumberField label="Lng" value={pin.lng} min={-180} max={180} step={0.5} onChange={(v) => setPin(index, { lng: v })} />
                <NumberField label="Lat" value={pin.lat} min={-90} max={90} step={0.5} onChange={(v) => setPin(index, { lat: v })} />
                <NumberField label="At" value={pin.at} min={0} max={length} step={0.1} suffix="s" onChange={(v) => setPin(index, { at: v })} />
              </div>
            </div>
          ))}
          {item.pins.length === 0 ? <p className="text-[10px] text-content-faint">No pins.</p> : null}
        </div>
      </InspectorSection>

      <InspectorSection
        title="Routes"
        action={
          <InspectorButton onClick={() => update((draft) => {
            draft.routes.push({ from: [-74, 40], to: [2, 48], at: 0.8, dur: 1.6, dashed: true })
          })}>
            <Plus className="h-3 w-3" aria-hidden /> Add
          </InspectorButton>
        }
      >
        <div className="space-y-1.5">
          {item.routes.map((route, index) => (
            <div key={index} className="rounded-md border border-line/70 bg-panel-alt/45 p-1.5">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[9px] font-bold text-sky-300">Route {index + 1}</span>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1 text-[9px] text-content-faint">
                    <input
                      type="checkbox"
                      checked={Boolean(route.dashed)}
                      onChange={(event) => setRoute(index, { dashed: event.target.checked })}
                      className="h-3 w-3 accent-[#a855f7]"
                    />
                    Dashed
                  </label>
                  <button type="button" onClick={() => update((draft) => removeAt(draft.routes, index))} aria-label="Remove route" className="rounded p-0.5 text-content-faint hover:text-danger">
                    <Trash2 className="h-3 w-3" aria-hidden />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1">
                <NumberField label="From lng" value={route.from[0]} min={-180} max={180} step={0.5} onChange={(v) => setRoute(index, { from: [v, route.from[1]] })} />
                <NumberField label="From lat" value={route.from[1]} min={-90} max={90} step={0.5} onChange={(v) => setRoute(index, { from: [route.from[0], v] })} />
                <NumberField label="To lng" value={route.to[0]} min={-180} max={180} step={0.5} onChange={(v) => setRoute(index, { to: [v, route.to[1]] })} />
                <NumberField label="To lat" value={route.to[1]} min={-90} max={90} step={0.5} onChange={(v) => setRoute(index, { to: [route.to[0], v] })} />
                <NumberField label="At" value={route.at} min={0} max={length} step={0.1} suffix="s" onChange={(v) => setRoute(index, { at: v })} />
                <NumberField label="Dur" value={route.dur} min={0.2} max={length} step={0.1} suffix="s" onChange={(v) => setRoute(index, { dur: v })} />
              </div>
            </div>
          ))}
          {item.routes.length === 0 ? <p className="text-[10px] text-content-faint">No routes.</p> : null}
        </div>
      </InspectorSection>
    </>
  )
}
