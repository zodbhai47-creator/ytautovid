import { nanoid } from 'nanoid'
import type { AssetRef, Project, Track, VideoItem } from '@/types/timeline'
import { findTrack, itemsOf } from '@/lib/editor/timelineOps'

function clone(project: Project): Project {
  return structuredClone(project)
}

function ensureVideoTrack(project: Project, type: 'main' | 'broll'): Track {
  const timeline = project.timeline!
  const existing = findTrack(timeline, type)
  if (existing) return existing
  const track: Track = { id: type, type, items: [] }
  timeline.tracks.push(track)
  return track
}

/** Adds a project asset to the main or B-roll track at the playhead. */
export function addAssetClip(
  project: Project,
  asset: AssetRef,
  type: 'main' | 'broll',
  at: number,
): { project: Project; clipId: string } {
  const next = clone(project)
  if (!next.timeline) return { project: next, clipId: '' }
  const track = ensureVideoTrack(next, type)
  const sourceLength = asset.kind === 'video' ? asset.duration ?? 4 : 3.5
  const length = Math.max(0.5, Math.min(type === 'broll' ? 4 : 30, sourceLength))
  const item: VideoItem = {
    id: `${type}-${nanoid(7)}`,
    assetId: asset.id,
    start: Math.max(0, at),
    end: Math.max(0, at) + length,
    srcIn: 0,
    speed: 1,
    volume: 0,
    transform: { x: 0.5, y: 0.5, scale: 1, rotation: 0 },
    motion: asset.kind === 'image' ? [] : [{ kind: 'zoom', from: 1, to: 1.05, ease: 'linear' }],
    kenBurns:
      asset.kind === 'image'
        ? { from: { x: 0, y: 0, w: 1, h: 1 }, to: { x: 0.055, y: 0.045, w: 0.89, h: 0.9 } }
        : undefined,
    transitionIn: { kind: 'cut', dur: 0 },
  }
  itemsOf(track).push(item)
  next.timeline.duration = Math.max(next.timeline.duration, item.end)
  next.updatedAt = Date.now()
  return { project: next, clipId: item.id }
}

export function setMusic(project: Project, asset: AssetRef): Project {
  const next = clone(project)
  if (!next.timeline) return next
  next.timeline.audio.music = {
    assetId: asset.id,
    gainDb: project.styleOverrides?.musicGainDb ?? -18,
    duck: { amountDb: project.styleOverrides?.duckAmountDb ?? 12, attack: 0.25, release: 0.7 },
  }
  next.updatedAt = Date.now()
  return next
}

export function removeMusic(project: Project): Project {
  const next = clone(project)
  if (!next.timeline) return next
  delete next.timeline.audio.music
  next.updatedAt = Date.now()
  return next
}

export function addSfx(project: Project, asset: AssetRef, at: number): Project {
  const next = clone(project)
  if (!next.timeline) return next
  next.timeline.audio.sfx.push({
    id: `sfx-${nanoid(7)}`,
    assetId: asset.id,
    at: Math.max(0, at),
    gainDb: -10,
  })
  next.timeline.duration = Math.max(next.timeline.duration, at + 0.5)
  next.updatedAt = Date.now()
  return next
}
