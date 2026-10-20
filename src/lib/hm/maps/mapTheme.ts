import type { MapItem } from '@/types/timeline'

export interface MapPalette {
  outerFrom: string
  outerTo: string
  sphere: string
  land: string
  landStroke: string
  border: string
  graticule: string
  route: string
  text: string
  muted: string
  shadow: string
}

const PALETTES: Record<MapItem['theme'], MapPalette> = {
  dark: {
    outerFrom: '#02040a',
    outerTo: '#07101e',
    sphere: '#081524',
    land: '#18253a',
    landStroke: '#2a3f5d',
    border: 'rgba(148,163,184,0.4)',
    graticule: 'rgba(125,211,252,0.13)',
    route: '#f0abfc',
    text: '#e2e8f0',
    muted: 'rgba(226,232,240,0.6)',
    shadow: 'rgba(0,0,0,0.55)',
  },
  light: {
    outerFrom: '#dbe4ee',
    outerTo: '#f8fafc',
    sphere: '#dbeafe',
    land: '#ffffff',
    landStroke: '#cbd5e1',
    border: 'rgba(71,85,105,0.42)',
    graticule: 'rgba(37,99,235,0.14)',
    route: '#be123c',
    text: '#0f172a',
    muted: 'rgba(15,23,42,0.62)',
    shadow: 'rgba(15,23,42,0.2)',
  },
  parchment: {
    outerFrom: '#c6b183',
    outerTo: '#eadfc4',
    sphere: '#d8c49b',
    land: '#f4e8c8',
    landStroke: '#c2a674',
    border: 'rgba(107,79,45,0.55)',
    graticule: 'rgba(120,90,45,0.18)',
    route: '#9a3412',
    text: '#2b2114',
    muted: 'rgba(43,33,20,0.64)',
    shadow: 'rgba(70,48,24,0.28)',
  },
}

export function mapPalette(theme: MapItem['theme']): MapPalette {
  return PALETTES[theme]
}

export function paintMapBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: MapPalette,
): void {
  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, palette.outerFrom)
  gradient.addColorStop(1, palette.outerTo)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
}
