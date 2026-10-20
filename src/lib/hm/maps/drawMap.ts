import { geoGraticule10, geoPath, type GeoPermissibleObjects } from 'd3-geo'
import type { MapItem } from '@/types/timeline'
import { clamp01 } from '@/lib/hm/ease'
import { withAlpha } from '@/lib/hm/color'
import { cameraAt, createProjection } from '@/lib/hm/maps/mapCamera'
import { drawHighlights, drawPins, drawRoutes } from '@/lib/hm/maps/mapOverlays'
import { mapPalette, paintMapBackdrop } from '@/lib/hm/maps/mapTheme'
import { COUNTRY_BORDERS, LAND } from '@/lib/hm/maps/world'

const SPHERE = { type: 'Sphere' } as GeoPermissibleObjects
const GRATICULE = geoGraticule10()

/**
 * Full-frame map layer. Camera keyframes, highlights, pins and routes all use
 * map-item local time, so the renderer remains a pure function of timeline t.
 */
export function drawMapItem(
  ctx: CanvasRenderingContext2D,
  item: MapItem,
  time: number,
  width: number,
  height: number,
): void {
  const local = time - item.start
  const fade = Math.min(1, clamp01(local / 0.32), clamp01((item.end - time) / 0.32))
  if (fade <= 0.002) return

  const camera = cameraAt(item.camera, local)
  const projection = createProjection(item.projection, width, height, camera)
  const path = geoPath(projection, ctx)
  const palette = mapPalette(item.theme)
  const globe = item.projection === 'globe'
  const accent = palette.route

  ctx.save()
  ctx.globalAlpha = fade
  paintMapBackdrop(ctx, width, height, palette)

  if (globe) {
    const glow = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.22,
      width / 2,
      height / 2,
      Math.min(width, height) * 0.54,
    )
    glow.addColorStop(0, withAlpha(accent, 0.1))
    glow.addColorStop(1, withAlpha(accent, 0))
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, width, height)

    ctx.beginPath()
    path(SPHERE)
    ctx.fillStyle = palette.sphere
    ctx.fill()
    ctx.strokeStyle = withAlpha(palette.text, 0.24)
    ctx.lineWidth = 1.2
    ctx.stroke()
  }

  ctx.beginPath()
  path(GRATICULE)
  ctx.strokeStyle = palette.graticule
  ctx.lineWidth = 0.65
  ctx.stroke()

  ctx.beginPath()
  path(LAND)
  ctx.fillStyle = palette.land
  ctx.fill()
  ctx.strokeStyle = palette.landStroke
  ctx.lineWidth = 0.8
  ctx.stroke()

  ctx.beginPath()
  path(COUNTRY_BORDERS)
  ctx.strokeStyle = palette.border
  ctx.lineWidth = 0.55
  ctx.stroke()

  drawHighlights(ctx, projection, item.highlight, local)
  drawRoutes(ctx, projection, item.routes, local, accent, globe, camera.center)
  drawPins(
    ctx,
    projection,
    item.pins,
    local,
    palette,
    globe,
    camera.center,
    width,
    height,
    accent,
  )

  // A soft edge shade keeps the map from looking like a flat atlas page.
  const shade = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.36,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.65,
  )
  shade.addColorStop(0, 'rgba(0,0,0,0)')
  shade.addColorStop(1, item.theme === 'light' ? 'rgba(15,23,42,0.08)' : 'rgba(0,0,0,0.34)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, width, height)
  ctx.restore()
}
