import { nanoid } from 'nanoid'
import type { GraphicItem, GraphicTemplate, MapItem, Project, Track } from '@/types/timeline'
import { GRAPHIC_SAMPLES } from '@/lib/hm/sampleGraphicsData'
import { GRAPHIC_BOXES, GRAPHIC_ENTER, type GraphicBoxKey } from '@/lib/pipeline/graphicLayout'
import { findPlace } from '@/lib/pipeline/placeIndex'
import { styleConfig } from '@/lib/styleConfig'
import { itemsOf } from '@/lib/editor/timelineOps'

function trackFor(project: Project, type: 'graphics' | 'maps'): Track {
  const timeline = project.timeline!
  const existing = timeline.tracks.find((track) => track.type === type)
  if (existing) return existing
  const track: Track = type === 'graphics' ? { id: type, type, items: [] } : { id: type, type, items: [] }
  timeline.tracks.push(track)
  return track
}

export function addGraphic(
  project: Project,
  template: GraphicTemplate,
  at: number,
  length = 4,
  text?: string,
): { project: Project; clipId: string } {
  const next = structuredClone(project)
  if (!next.timeline) return { project: next, clipId: '' }
  const sample = GRAPHIC_SAMPLES.find((entry) => entry.template === template) ?? GRAPHIC_SAMPLES[0]!
  const layout = GRAPHIC_BOXES[next.timeline.aspect][template as GraphicBoxKey]
  const style = styleConfig(next.styleId)
  const props: GraphicItem['props'] = { ...sample.props, accent: style.accent }
  const trimmed = text?.trim()
  if (trimmed) {
    if (template === 'lowerThird' || template === 'chapterTitle' || template === 'bulletList' || template === 'timeline' || template === 'barCompare') {
      props.title = trimmed
    } else if (template === 'quoteCard') {
      props.quote = trimmed
    } else if (template === 'dateStamp') {
      props.date = trimmed
    } else if (template === 'sourceTag') {
      props.source = trimmed
    } else if (template === 'subscribeCta' || template === 'highlightBox' || template === 'progressBar') {
      props.label = trimmed
    } else if (template === 'splitScreen') {
      props.left = trimmed
    } else {
      props.text = trimmed
    }
  }
  const item: GraphicItem = {
    id: `gfx-${nanoid(7)}`,
    template,
    props,
    box: layout ? { ...layout } : { ...sample.box },
    start: Math.max(0, at),
    end: Math.max(0.4, at + length),
    animIn: GRAPHIC_ENTER[template].animIn ?? sample.animIn,
    animOut: GRAPHIC_ENTER[template].animOut ?? sample.animOut,
  }
  itemsOf(trackFor(next, 'graphics')).push(item)
  next.timeline.duration = Math.max(next.timeline.duration, item.end)
  next.updatedAt = Date.now()
  return { project: next, clipId: item.id }
}

export function addMap(
  project: Project,
  at: number,
  placeQuery: string,
  projection: MapItem['projection'],
  theme: MapItem['theme'],
): { project: Project; clipId: string; matched: boolean } {
  const next = structuredClone(project)
  if (!next.timeline) return { project: next, clipId: '', matched: false }
  const place = findPlace(placeQuery)
  const style = styleConfig(next.styleId)
  const center = place?.center ?? [8, 22]
  const length = 5
  const item: MapItem = {
    id: `map-${nanoid(7)}`,
    projection,
    theme,
    start: Math.max(0, at),
    end: Math.max(0.5, at + length),
    camera: [
      { t: 0, center, zoom: 1.15 },
      { t: length, center, zoom: 2.15 },
    ],
    highlight: place ? [{ name: place.country, color: style.accent, at: 0.45 }] : [],
    pins:
      place?.pin && place.pinLabel
        ? [{ lng: place.pin[0], lat: place.pin[1], label: place.pinLabel, at: 0.7 }]
        : [],
    routes: [],
  }
  itemsOf(trackFor(next, 'maps')).push(item)
  next.timeline.duration = Math.max(next.timeline.duration, item.end)
  next.updatedAt = Date.now()
  return { project: next, clipId: item.id, matched: Boolean(place) }
}
