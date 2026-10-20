import type { GraphicItem, MapItem, Timeline, VideoItem } from '@/types/timeline'
import { GRAPHIC_SAMPLES } from '@/lib/hm/sampleGraphicsData'

export const GRAPHIC_SECONDS = 2
export const MAP_SECONDS = 3.6
export const GRAPHICS_BASE_SECONDS = 30
export const GRAPHICS_DURATION = GRAPHICS_BASE_SECONDS + MAP_SECONDS * 3

function graphicItems(): GraphicItem[] {
  return GRAPHIC_SAMPLES.map((sample, index) => {
    const start = index * GRAPHIC_SECONDS
    return {
      id: `graphic-${index + 1}`,
      template: sample.template,
      props: sample.props,
      box: sample.box,
      start,
      end: start + GRAPHIC_SECONDS - 0.08,
      animIn: sample.animIn,
      animOut: sample.animOut,
    }
  })
}

function mapItems(): MapItem[] {
  const start = GRAPHICS_BASE_SECONDS
  return [
    {
      id: 'map-1',
      start,
      end: start + MAP_SECONDS,
      projection: 'mercator',
      theme: 'dark',
      camera: [
        { t: 0, center: [8, 48], zoom: 1.15 },
        { t: MAP_SECONDS, center: [58, 30], zoom: 3.1 },
      ],
      highlight: [{ name: 'China', color: '#f59e0b', at: 0.35 }],
      pins: [
        { lng: -0.12, lat: 51.5, label: 'London', at: 0.45 },
        { lng: 116.4, lat: 39.9, label: 'Beijing', at: 1.2 },
      ],
      routes: [
        { from: [-0.12, 51.5], to: [116.4, 39.9], at: 0.75, dur: 2.15, dashed: true },
      ],
    },
    {
      id: 'map-2',
      start: start + MAP_SECONDS,
      end: start + MAP_SECONDS * 2,
      projection: 'naturalEarth',
      theme: 'parchment',
      camera: [
        { t: 0, center: [-55, 36], zoom: 1.15 },
        { t: MAP_SECONDS, center: [-90, 38], zoom: 2.35 },
      ],
      highlight: [{ name: 'United States of America', color: '#0e7490', at: 0.35 }],
      pins: [
        { lng: -74, lat: 40.7, label: 'New York', at: 0.5 },
        { lng: -118.2, lat: 34.1, label: 'Los Angeles', at: 1.1 },
      ],
      routes: [{ from: [-74, 40.7], to: [-118.2, 34.1], at: 0.7, dur: 2.2 }],
    },
    {
      id: 'map-3',
      start: start + MAP_SECONDS * 2,
      end: start + MAP_SECONDS * 3,
      projection: 'globe',
      theme: 'light',
      camera: [
        { t: 0, center: [6, 38], zoom: 1 },
        { t: MAP_SECONDS, center: [-48, -14], zoom: 1.12 },
      ],
      highlight: [{ name: 'Brazil', color: '#7c3aed', at: 0.4 }],
      pins: [
        { lng: -9.1, lat: 38.7, label: 'Lisbon', at: 0.45 },
        { lng: -46.6, lat: -23.5, label: 'São Paulo', at: 1.15 },
      ],
      routes: [
        { from: [-9.1, 38.7], to: [-46.6, -23.5], at: 0.75, dur: 2.2, dashed: true },
      ],
    },
  ]
}

export function createGraphicsSampleTimeline(): Timeline {
  const base: VideoItem = {
    id: 'graphics-base',
    assetId: 'graphics-base',
    start: 0,
    end: GRAPHICS_BASE_SECONDS,
    srcIn: 0,
    speed: 1,
    volume: 0,
    transform: { x: 0.5, y: 0.5, scale: 1, rotation: 0 },
    motion: [{ kind: 'zoom', from: 1, to: 1.05, ease: 'linear' }],
    transitionIn: { kind: 'cut', dur: 0 },
  }

  return {
    version: 1,
    fps: 30,
    width: 1280,
    height: 720,
    aspect: '16:9',
    duration: GRAPHICS_DURATION,
    tracks: [
      { id: 'main', type: 'main', items: [base] },
      { id: 'maps', type: 'maps', items: mapItems() },
      { id: 'graphics', type: 'graphics', items: graphicItems() },
    ],
    captions: {
      enabled: false,
      groups: [],
      style: {
        font: 'Montserrat',
        weight: 800,
        size: 44,
        color: '#ffffff',
        stroke: 4,
        strokeColor: '#09090f',
        posY: 0.82,
        maxLines: 2,
        maxChars: 48,
        maxWords: 4,
        case: 'upper',
        animation: 'none',
      },
    },
    audio: {
      voice: { assetId: 'voice', gainDb: 0 },
      sfx: [],
      normalizeLufs: -16,
    },
    look: {
      grade: 'none',
      vignette: 0.16,
      grain: 0.05,
      letterbox: false,
    },
    words: [],
  }
}
