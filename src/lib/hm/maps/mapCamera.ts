import {
  geoMercator,
  geoNaturalEarth1,
  geoOrthographic,
  type GeoProjection,
} from 'd3-geo'
import type { MapItem } from '@/types/timeline'
import { ease, clamp01 } from '@/lib/hm/ease'

export interface CameraState {
  center: [number, number]
  zoom: number
}

const DEFAULT_CAMERA: CameraState = { center: [8, 22], zoom: 1 }

function shortestDelta(from: number, to: number): number {
  return ((to - from + 540) % 360) - 180
}

/** Camera keyframe times are relative to the map item start. */
export function cameraAt(frames: MapItem['camera'], local: number): CameraState {
  if (frames.length === 0) return DEFAULT_CAMERA
  const sorted = [...frames].sort((a, b) => a.t - b.t)
  if (local <= sorted[0]!.t) {
    return { center: [...sorted[0]!.center], zoom: sorted[0]!.zoom }
  }
  const last = sorted[sorted.length - 1]!
  if (local >= last.t) return { center: [...last.center], zoom: last.zoom }

  for (let index = 0; index < sorted.length - 1; index += 1) {
    const from = sorted[index]!
    const to = sorted[index + 1]!
    if (local < from.t || local >= to.t) continue
    const p = ease(clamp01((local - from.t) / Math.max(0.0001, to.t - from.t)), 'easeInOutCubic')
    return {
      center: [
        from.center[0] + shortestDelta(from.center[0], to.center[0]) * p,
        from.center[1] + (to.center[1] - from.center[1]) * p,
      ],
      zoom: from.zoom + (to.zoom - from.zoom) * p,
    }
  }
  return { center: [...last.center], zoom: last.zoom }
}

const BASE_SCALES = new Map<string, number>()

function baseProjection(kind: MapItem['projection']): GeoProjection {
  if (kind === 'globe') return geoOrthographic()
  if (kind === 'naturalEarth') return geoNaturalEarth1()
  return geoMercator()
}

function baseScale(kind: MapItem['projection'], width: number, height: number): number {
  const key = `${kind}:${width}x${height}`
  const cached = BASE_SCALES.get(key)
  if (cached) return cached
  const projection = baseProjection(kind)
  projection.fitSize([width * 0.88, height * 0.88], { type: 'Sphere' })
  const scale = projection.scale()
  BASE_SCALES.set(key, scale)
  return scale
}

export function createProjection(
  kind: MapItem['projection'],
  width: number,
  height: number,
  camera: CameraState,
): GeoProjection {
  const projection = baseProjection(kind)
  const scale = baseScale(kind, width, height) * Math.max(0.3, camera.zoom)
  projection.translate([width / 2, height / 2]).scale(scale)
  if (kind === 'globe') {
    projection
      .rotate([-camera.center[0], -camera.center[1]])
      .clipAngle(90)
  } else {
    projection.center(camera.center)
  }
  return projection
}
