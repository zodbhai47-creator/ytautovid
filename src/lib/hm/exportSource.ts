import {
  ALL_FORMATS,
  BlobSource,
  CanvasSink,
  Input,
  UrlSource,
} from 'mediabunny'
import type { AssetRef, Timeline, VideoItem } from '@/types/timeline'
import { sourceTimeAt } from '@/lib/hm/motion'
import type { FrameSource } from '@/lib/hm/source'

export interface ExportSourceOptions {
  assets: AssetRef[]
  /** Resolve IndexedDB blobs for uploads; stock assets may fall back to their URL. */
  loadBlob?: (asset: AssetRef) => Promise<Blob | null | undefined>
}

interface VideoSlot {
  input: Input
  sink: CanvasSink
  latest: CanvasImageSource | null
  timestamp: number
  frameDuration: number
}

interface ImageSlot {
  image: HTMLImageElement
}

type ResolvedSource = Blob | string

/**
 * Deterministic frame source for export. Mediabunny decodes video frames on
 * demand; the synchronous FrameSource contract returns the most recently
 * warmed frame. Export loops should await `warm()` (or `warmTimelineFrame()`)
 * before calling `renderFrame()`.
 */
export class ExportSource implements FrameSource {
  private readonly assets = new Map<string, AssetRef>()
  private readonly videos = new Map<string, VideoSlot>()
  private readonly images = new Map<string, ImageSlot>()
  private readonly videoLoads = new Map<string, Promise<void>>()
  private readonly imageLoads = new Map<string, Promise<void>>()
  private readonly failures = new Map<string, string>()
  private readonly objectUrls: string[] = []
  private readonly loadBlob?: ExportSourceOptions['loadBlob']

  constructor(options: ExportSourceOptions) {
    for (const asset of options.assets) this.assets.set(asset.id, asset)
    this.loadBlob = options.loadBlob
  }

  private async resolveSource(asset: AssetRef): Promise<ResolvedSource | null> {
    const blob = this.loadBlob ? await this.loadBlob(asset) : null
    if (blob) return blob
    return asset.url ?? null
  }

  private mediaSource(source: ResolvedSource): BlobSource | UrlSource {
    return typeof source === 'string' ? new UrlSource(source) : new BlobSource(source)
  }

  private async openVideo(assetId: string): Promise<void> {
    const asset = this.assets.get(assetId)
    if (!asset || asset.kind !== 'video') return
    let input: Input | null = null
    try {
      const resolved = await this.resolveSource(asset)
      if (!resolved) throw new Error('No file or URL for video asset')
      input = new Input({ formats: ALL_FORMATS, source: this.mediaSource(resolved) })
      const track = await input.getPrimaryVideoTrack()
      if (!track) throw new Error('No decodable video track')
      if (!(await track.canDecode())) throw new Error('Browser cannot decode this video')
      this.videos.set(assetId, {
        input,
        sink: new CanvasSink(track),
        latest: null,
        timestamp: -1,
        frameDuration: 1 / 30,
      })
    } catch (error) {
      input?.dispose()
      this.failures.set(assetId, error instanceof Error ? error.message : String(error))
    }
  }

  private async openImage(assetId: string): Promise<void> {
    const asset = this.assets.get(assetId)
    if (!asset || asset.kind !== 'image') return
    try {
      const resolved = await this.resolveSource(asset)
      if (!resolved) throw new Error('No file or URL for image asset')
      let url: string
      if (resolved instanceof Blob) {
        url = URL.createObjectURL(resolved)
        this.objectUrls.push(url)
      } else {
        url = resolved
      }
      const image = new Image()
      image.decoding = 'async'
      if (typeof url === 'string' && /^https?:/i.test(url)) image.crossOrigin = 'anonymous'
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve()
        image.onerror = () => reject(new Error('Image failed to load'))
        image.src = url
      })
      this.images.set(assetId, { image })
    } catch (error) {
      this.failures.set(assetId, error instanceof Error ? error.message : String(error))
    }
  }

  private ensureVideo(assetId: string): Promise<void> {
    const existing = this.videoLoads.get(assetId)
    if (existing) return existing
    if (this.videos.has(assetId) || this.failures.has(assetId)) return Promise.resolve()
    const load = this.openVideo(assetId).finally(() => this.videoLoads.delete(assetId))
    this.videoLoads.set(assetId, load)
    return load
  }

  private ensureImage(assetId: string): Promise<void> {
    const existing = this.imageLoads.get(assetId)
    if (existing) return existing
    if (this.images.has(assetId) || this.failures.has(assetId)) return Promise.resolve()
    const load = this.openImage(assetId).finally(() => this.imageLoads.delete(assetId))
    this.imageLoads.set(assetId, load)
    return load
  }

  /** Decode and cache one exact source frame. Await this before rendering. */
  async warm(assetId: string, srcTime: number): Promise<CanvasImageSource | null> {
    const asset = this.assets.get(assetId)
    if (!asset) return null
    if (asset.kind === 'image') {
      await this.ensureImage(assetId)
      const slot = this.images.get(assetId)
      return slot && slot.image.complete && slot.image.naturalWidth > 0 ? slot.image : null
    }
    if (asset.kind !== 'video') return null
    await this.ensureVideo(assetId)
    const slot = this.videos.get(assetId)
    if (!slot) return null
    const wrapped = await slot.sink.getCanvas(Math.max(0, srcTime))
    if (wrapped) {
      slot.latest = wrapped.canvas as CanvasImageSource
      slot.timestamp = wrapped.timestamp
      slot.frameDuration = wrapped.duration || slot.frameDuration
    }
    return slot.latest
  }

  /**
   * Warm every visual clip that is active at `time`, plus clips starting within
   * `lookahead` seconds. Export loops typically await this once per frame.
   */
  async warmTimelineFrame(timeline: Timeline, time: number, lookahead = 0): Promise<void> {
    const tasks: Promise<unknown>[] = []
    for (const track of timeline.tracks) {
      if (track.type !== 'main' && track.type !== 'broll') continue
      for (const item of track.items as VideoItem[]) {
        const active = time >= item.start && time < item.end
        const upcoming = lookahead > 0 && item.start >= time && item.start <= time + lookahead
        if (!active && !upcoming) continue
        const sourceTime = active ? sourceTimeAt(item, time) : item.srcIn
        tasks.push(this.warm(item.assetId, sourceTime))
      }
    }
    await Promise.allSettled(tasks)
  }

  getFrame(assetId: string, srcTime: number): CanvasImageSource | null {
    const asset = this.assets.get(assetId)
    if (!asset || asset.kind === 'audio') return null
    if (asset.kind === 'image') {
      void this.ensureImage(assetId)
      const slot = this.images.get(assetId)
      return slot && slot.image.complete && slot.image.naturalWidth > 0 ? slot.image : null
    }

    const slot = this.videos.get(assetId)
    if (!slot) {
      void this.ensureVideo(assetId)
      return null
    }
    if (!slot.latest || Math.abs(slot.timestamp - srcTime) > Math.max(0.02, slot.frameDuration * 0.75)) {
      void this.warm(assetId, srcTime).catch(() => undefined)
    }
    return slot.latest
  }

  /** Error text for an asset that Mediabunny could not open, if any. */
  failureFor(assetId: string): string | undefined {
    return this.failures.get(assetId)
  }

  /** All decode/open errors collected while warming frames. */
  failureEntries(): { assetId: string; message: string }[] {
    return [...this.failures.entries()].map(([assetId, message]) => ({ assetId, message }))
  }

  destroy(): void {
    for (const slot of this.videos.values()) slot.input.dispose()
    for (const slot of this.images.values()) slot.image.src = ''
    for (const url of this.objectUrls) URL.revokeObjectURL(url)
    this.videos.clear()
    this.images.clear()
    this.videoLoads.clear()
    this.imageLoads.clear()
    this.objectUrls.length = 0
  }
}
