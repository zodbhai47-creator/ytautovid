import { geoDistance, geoInterpolate, geoPath, type GeoProjection } from 'd3-geo'
import type { LineString } from 'geojson'
import type { MapItem } from '@/types/timeline'
import { clamp, withAlpha } from '@/lib/hm/color'
import { clamp01, ease } from '@/lib/hm/ease'
import { findCountry } from '@/lib/hm/maps/world'
import type { MapPalette } from '@/lib/hm/maps/mapTheme'

type Point = [number, number]

function project(point: Point, projection: GeoProjection): [number, number] | null {
  const value = projection(point)
  return value && Number.isFinite(value[0]) && Number.isFinite(value[1]) ? value : null
}

function onFront(point: Point, center: Point): boolean {
  return geoDistance(point, center) <= Math.PI / 2 + 0.001
}

export function drawHighlights(
  ctx: CanvasRenderingContext2D,
  projection: GeoProjection,
  highlights: MapItem['highlight'],
  local: number,
): void {
  const path = geoPath(projection, ctx)
  for (const highlight of highlights) {
    if (local < highlight.at) continue
    const country = findCountry(highlight.name)
    if (!country) continue
    const p = ease(clamp01((local - highlight.at) / 0.45))
    ctx.save()
    const inherited = ctx.globalAlpha
    ctx.globalAlpha = inherited * p
    ctx.beginPath()
    path(country)
    ctx.fillStyle = highlight.color
    ctx.fill()
    ctx.globalAlpha = inherited * p * (0.55 + 0.2 * Math.sin(local * 2.4))
    ctx.strokeStyle = withAlpha(highlight.color, 0.9)
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.restore()
  }
}

export function drawRoutes(
  ctx: CanvasRenderingContext2D,
  projection: GeoProjection,
  routes: MapItem['routes'],
  local: number,
  color: string,
  globe: boolean,
  center: Point,
): void {
  const path = geoPath(projection, ctx)
  for (const route of routes) {
    if (local < route.at) continue
    const progress = ease(clamp01((local - route.at) / Math.max(0.1, route.dur)))
    if (progress <= 0) continue

    const steps = 72
    const last = Math.max(1, Math.round(steps * progress))
    const interpolate = geoInterpolate(route.from, route.to)
    const coordinates: Point[] = []
    for (let index = 0; index <= last; index += 1) {
      const point = interpolate(index / steps)
      coordinates.push([point[0], point[1]])
    }
    const line: LineString = { type: 'LineString', coordinates }
    const dash = route.dashed ? [9, 7] : []

    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.setLineDash(dash)
    ctx.lineDashOffset = -local * 34
    ctx.beginPath()
    path(line)
    ctx.strokeStyle = withAlpha(color, 0.22)
    ctx.lineWidth = 9
    ctx.stroke()
    ctx.beginPath()
    path(line)
    ctx.strokeStyle = color
    ctx.lineWidth = 2.6
    ctx.stroke()
    ctx.setLineDash([])

    const head = coordinates[coordinates.length - 1]
    if (head && (!globe || onFront(head as Point, center))) {
      const headPoint = project(head as Point, projection)
      if (headPoint) {
        ctx.fillStyle = color
        ctx.shadowColor = withAlpha(color, 0.9)
        ctx.shadowBlur = 14
        ctx.beginPath()
        ctx.arc(headPoint[0], headPoint[1], 4, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowBlur = 0
      }
    }

    if (!globe || onFront(route.from, center)) {
      const start = project(route.from, projection)
      if (start) {
        ctx.fillStyle = withAlpha(color, 0.9)
        ctx.beginPath()
        ctx.arc(start[0], start[1], 3.5, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()
  }
}

export function drawPins(
  ctx: CanvasRenderingContext2D,
  projection: GeoProjection,
  pins: MapItem['pins'],
  local: number,
  palette: MapPalette,
  globe: boolean,
  center: Point,
  width: number,
  height: number,
  accent: string,
): void {
  for (const pin of pins) {
    const age = local - pin.at
    if (age < 0) continue
    const point = project([pin.lng, pin.lat], projection)
    if (!point) continue
    if (globe && !onFront([pin.lng, pin.lat], center)) continue

    const p = ease(clamp01(age / 0.42))
    const [x, y] = point
    const labelP = clamp01((age - 0.12) / 0.4)
    const inherited = ctx.globalAlpha
    ctx.save()
    ctx.globalAlpha = inherited * Math.min(1, p)

    const ringP = clamp01(age / 1.25)
    if (ringP < 1) {
      ctx.strokeStyle = withAlpha(accent, (1 - ringP) * 0.55)
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(x, y, 9 + ringP * 22, 0, Math.PI * 2)
      ctx.stroke()
    }

    ctx.fillStyle = accent
    ctx.shadowColor = withAlpha(accent, 0.85)
    ctx.shadowBlur = 12
    ctx.beginPath()
    ctx.arc(x, y + (1 - p) * 8, 4.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.strokeStyle = withAlpha(accent, 0.55)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(x, y + (1 - p) * 8, 9, 0, Math.PI * 2)
    ctx.stroke()

    if (labelP > 0.001) {
      ctx.globalAlpha *= labelP
      ctx.font = '600 11px "JetBrains Mono", monospace'
      let text = pin.label
      const maxTextWidth = Math.max(24, width - 64)
      while (text.length > 1 && ctx.measureText(`${text}…`).width > maxTextWidth) {
        text = text.slice(0, -1)
      }
      if (text !== pin.label) text = `${text.trimEnd()}…`
      const textWidth = ctx.measureText(text).width
      const labelWidth = Math.min(width - 24, textWidth + 20)
      const labelHeight = 24
      const labelX = clamp(x + 12, 8, width - labelWidth - 8)
      const labelY = clamp(y - 38, 8, height - labelHeight - 8)
      ctx.fillStyle = palette.text
      ctx.beginPath()
      ctx.roundRect(labelX, labelY, labelWidth, labelHeight, 5)
      ctx.fill()
      ctx.fillStyle = palette.outerFrom
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, labelX + 10, labelY + labelHeight / 2 + 0.5)
    }
    ctx.restore()
  }
}
