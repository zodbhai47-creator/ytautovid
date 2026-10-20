import { useMemo, useState } from 'react'
import { Map as MapIcon, Plus } from 'lucide-react'
import type { MapItem, Project, Timeline } from '@/types/timeline'
import { addMap } from '@/lib/editor/graphicActions'
import { findPlace } from '@/lib/pipeline/placeIndex'
import { useEditorStore } from '@/stores/editorStore'
import { Input, Select, useToast } from '@/components/ui'
import { formatTime } from '@/lib/utils'
import { PanelTitle } from './PanelParts'

const QUICK_PLACES = ['United States', 'United Kingdom', 'China', 'Brazil', 'Egypt']

interface MapsPanelProps {
  project: Project
  timeline: Timeline
}

export function MapsPanel({ project, timeline }: MapsPanelProps) {
  const toast = useToast()
  const [place, setPlace] = useState('United States')
  const [projection, setProjection] = useState<MapItem['projection']>('naturalEarth')
  const [theme, setTheme] = useState<MapItem['theme']>('dark')
  const match = useMemo(() => findPlace(place), [place])

  const add = () => {
    const at = useEditorStore.getState().playhead
    const result = addMap(project, at, place, projection, theme)
    useEditorStore.getState().applyProject(result.project)
    useEditorStore.getState().select([result.clipId])
    toast({
      title: result.matched ? `Map added · ${match?.country}` : 'Map added',
      description: result.matched
        ? `Camera opens on ${match?.label ?? match?.country} at ${formatTime(at)}.`
        : 'No bundled match; the map starts at a world view. Add keyframes in the Inspector.',
      variant: result.matched ? 'success' : 'warning',
    })
  }

  return (
    <div>
      <PanelTitle
        title="Animated maps"
        detail="Bundled Natural Earth geometry. No tiles, keys or network requests."
      />
      <div className="space-y-3">
        <Input
          label="Place"
          value={place}
          onChange={(event) => setPlace(event.target.value)}
          placeholder="Country or city"
          hint={match ? `Matched ${match.label}, ${match.country}` : 'No match in the bundled gazetteer — world view.'}
        />
        <div className="flex flex-wrap gap-1">
          {QUICK_PLACES.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setPlace(name)}
              className="rounded border border-line bg-panel-alt px-1.5 py-1 text-[9px] font-semibold text-content-muted transition hover:border-accent/40 hover:text-white"
            >
              {name}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Select
            label="Projection"
            value={projection}
            onChange={(event) => setProjection(event.target.value as MapItem['projection'])}
            options={[
              { value: 'naturalEarth', label: 'Natural Earth' },
              { value: 'mercator', label: 'Mercator' },
              { value: 'globe', label: 'Globe' },
            ]}
          />
          <Select
            label="Theme"
            value={theme}
            onChange={(event) => setTheme(event.target.value as MapItem['theme'])}
            options={[
              { value: 'dark', label: 'Dark' },
              { value: 'light', label: 'Light' },
              { value: 'parchment', label: 'Parchment' },
            ]}
          />
        </div>
        <button
          type="button"
          onClick={add}
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-accent/50 bg-accent/15 text-xs font-bold text-accent-soft transition hover:bg-accent/25"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden />
          Add map at playhead
        </button>
      </div>
      <div className="mt-4 rounded-lg border border-line/60 bg-panel-alt/40 p-3">
        <div className="flex items-center gap-2 text-[10px] font-bold text-content">
          <MapIcon className="h-3.5 w-3.5 text-sky-300" aria-hidden />
          {timeline.aspect} · {formatTime(timeline.duration)} timeline
        </div>
        <p className="mt-1.5 text-[10px] leading-relaxed text-content-faint">
          The Inspector exposes camera keyframes, country highlights, pins and routes. Countries must exist in the
          bundled atlas.
        </p>
      </div>
    </div>
  )
}
