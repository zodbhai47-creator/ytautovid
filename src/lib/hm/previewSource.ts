import type { AssetRef, Timeline } from '@/types/timeline'
import type { FrameSource } from '@/lib/hm/source'

interface Clip {
  assetId: string
  start: number
  end: number
  srcIn: number
  speed: number
}

interface VideoPool {
  kind: 'video'
  video: HTMLVideoElement
}

interface ImagePool {
  kind: 'image'
  image: HTMLImageElement
}

type Pool = VideoPool | ImagePool

function collectClips(timeline: Timeline): Clip[] {
  const clips: Clip[] = []
  for (const track of timeline.tracks) {
    if (track.type !== 'main' && track.type !== 'broll') continue
    if (timeline.trackState?.[track.type]?.hidden) continue
    for (const item of track.items) {
      clips.push({
        assetId: item.assetId,
        start: item.start,
        end: item.end,
        srcIn: item.srcIn,
        speed: item.speed || 1,
      })
    }
  }
  return clips.sort((left, right) => left.start - right.start)
}

function clampRate(value: number): number {
  return Math.max(0.25, Math.min(4, Number.isFinite(value) ? value : 1))
}

/**
 * Preview frame source: one pooled video/image per asset, with active clips
 * played in real time and the next two upcoming clips preloaded.
 */
export class PreviewSource implements FrameSource {
  private readonly pools = new Map<string, Pool>()
  private readonly kinds = new Map<string, AssetRef['kind']>()
  private readonly urls: Record<string, string>
  private clips: Clip[]
  private readonly primed = new Set<string>()
  private playing = false
  private rate = 1

  constructor(assets: AssetRef[], timeline: Timeline, urls: Record<string, string>) {
    this.urls = urls
    this.clips = collectClips(timeline)
    for (const asset of assets) this.kinds.set(asset.id, asset.kind)
  }

  /** Keeps pooled media alive while edits update clip timing. */
  syncTimeline(timeline: Timeline): void {
    this.clips = collectClips(timeline)
  }

  private ensure(assetId: string): Pool | null {
    const existing = this.pools.get(assetId)
    if (existing) return existing
    const url = this.urls[assetId]
    if (!url) return null
    const kind = this.kinds.get(assetId)

    if (kind === 'image') {
      const image = new Image()
      image.decoding = 'async'
      image.src = url
      const pool: ImagePool = { kind: 'image', image }
      this.pools.set(assetId, pool)
      return pool
    }

    if (kind === 'video') {
      const video = document.createElement('video')
      video.src = url
      video.muted = true
      video.playsInline = true
      video.preload = 'auto'
      const pool: VideoPool = { kind: 'video', video }
      this.pools.set(assetId, pool)
      video.load()
      return pool
    }
    return null
  }

  prepare(time: number, playing: boolean, rate: number): void {
    const justStarted = playing && !this.playing && rate > 0
    this.playing = playing
    this.rate = rate
    const active = new Set<string>()

    for (const clip of this.clips) {
      if (time < clip.start || time >= clip.end) continue
      active.add(clip.assetId)
      const pool = this.ensure(clip.assetId)
      if (!pool || pool.kind !== 'video') continue
      const target = Math.max(0, clip.srcIn + (time - clip.start) * clip.speed)
      const drift = Math.abs(pool.video.currentTime - target)
      const threshold = justStarted ? 0.04 : playing && rate > 0 ? 0.45 : 0.08
      if (drift > threshold) {
        try {
          pool.video.currentTime = target
        } catch {
          // Metadata may still be loading; getFrame returns null until ready.
        }
      }
      pool.video.playbackRate = rate > 0 ? clampRate(clip.speed * rate) : 1
      if (playing && rate > 0) void pool.video.play().catch(() => undefined)
      else pool.video.pause()
    }

    for (const [assetId, pool] of this.pools) {
      if (pool.kind === 'video' && !active.has(assetId)) pool.video.pause()
    }

    // Preload the next two visual clips, not the whole project.
    const upcoming = this.clips.filter((clip) => clip.start > time).slice(0, 2)
    for (const clip of upcoming) {
      const pool = this.ensure(clip.assetId)
      if (!pool || pool.kind !== 'video' || this.primed.has(clip.assetId)) continue
      this.primed.add(clip.assetId)
      try {
        pool.video.currentTime = Math.max(0, clip.srcIn - 0.04)
      } catch {
        // The preload still starts from zero if a seek is not ready yet.
      }
    }
  }

  getFrame(assetId: string, srcTime: number): CanvasImageSource | null {
    const pool = this.ensure(assetId)
    if (!pool) return null
    if (pool.kind === 'image') {
      return pool.image.complete && pool.image.naturalWidth > 0 ? pool.image : null
    }
    if (pool.video.readyState < 2) return null
    if (this.playing && this.rate > 0) return pool.video
    if (Math.abs(pool.video.currentTime - srcTime) > 0.06) {
      try {
        pool.video.currentTime = Math.max(0, srcTime)
      } catch {
        return null
      }
    }
    return pool.video
  }

  /** Pause, but keep pooled elements alive for the next play. */
  pause(): void {
    this.playing = false
    for (const pool of this.pools.values()) {
      if (pool.kind === 'video') pool.video.pause()
    }
  }

  destroy(): void {
    for (const pool of this.pools.values()) {
      if (pool.kind === 'video') {
        pool.video.pause()
        pool.video.removeAttribute('src')
        pool.video.load()
      } else {
        pool.image.src = ''
      }
    }
    this.pools.clear()
    this.primed.clear()
  }
}
