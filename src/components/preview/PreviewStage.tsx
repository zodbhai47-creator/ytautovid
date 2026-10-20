import { useEffect, useRef, useState } from 'react'
import type { AssetRef, Project, Timeline, VideoItem } from '@/types/timeline'
import { activeVideo, grade, itemTransform } from '@/lib/preview'
import { CaptionOverlay } from '@/components/preview/CaptionOverlay'

interface MediaLayerProps {
  item: VideoItem
  asset: AssetRef
  url: string
  time: number
  playing: boolean
}

function MediaLayer({ item, asset, url, time, playing }: MediaLayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const isImage = asset.kind === 'image'

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.currentTime = Math.max(0, item.srcIn)
  }, [item.id, item.srcIn, url])

  useEffect(() => {
    const video = videoRef.current
    if (!video || isImage || !ready) return
    if (playing) void video.play().catch(() => undefined)
    else video.pause()
  }, [isImage, playing, ready])

  useEffect(() => {
    const video = videoRef.current
    if (!video || isImage || !ready) return
    const expected = item.srcIn + (time - item.start) * Math.max(0.1, item.speed)
    if (Math.abs(video.currentTime - expected) > (playing ? 0.45 : 0.12)) {
      video.currentTime = Math.max(0, Math.min(expected, Math.max(0, (video.duration || expected) - 0.05)))
    }
    if (!playing) video.pause()
  }, [isImage, item.end, item.speed, item.srcIn, item.start, playing, ready, time])

  if (failed) return null

  const transform = itemTransform(item, time, isImage)
  const style = {
    transform,
    opacity: ready ? 1 : 0,
    transition: 'opacity 140ms ease',
  }

  if (isImage) {
    return (
      <img
        src={url}
        alt=""
        draggable={false}
        onLoad={() => setReady(true)}
        onError={() => setFailed(true)}
        className="no-drag absolute inset-0 h-full w-full object-cover"
        style={{ ...style, willChange: 'transform' }}
      />
    )
  }

  return (
    <video
      ref={videoRef}
      src={url}
      poster={asset.posterUrl}
      muted
      playsInline
      preload="auto"
      disablePictureInPicture
      onLoadedData={() => setReady(true)}
      onCanPlay={() => setReady(true)}
      onError={() => setFailed(true)}
      className="absolute inset-0 h-full w-full object-cover"
      style={{ ...style, willChange: 'transform' }}
    />
  )
}

export interface PreviewStageProps {
  project: Project
  timeline: Timeline
  urls: Record<string, string>
  time: number
  playing: boolean
}

export function PreviewStage({ project, timeline, urls, time, playing }: PreviewStageProps) {
  const assets = new Map(project.assets.map((asset) => [asset.id, asset]))
  const main = activeVideo(timeline, 'main', time)
  const broll = activeVideo(timeline, 'broll', time)
  const mainAsset = main ? assets.get(main.assetId) : undefined
  const brollAsset = broll ? assets.get(broll.assetId) : undefined
  const mainUrl = main ? urls[main.assetId] : undefined
  const brollUrl = broll ? urls[broll.assetId] : undefined
  const look = grade(timeline.look)

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#050508]"
      style={{ containerType: 'inline-size' }}
    >
      <div className="absolute inset-0" style={{ filter: look.filter }}>
        {main && mainAsset && mainUrl ? (
          <MediaLayer
            key={`main-${main.id}-${mainUrl}`}
            item={main}
            asset={mainAsset}
            url={mainUrl}
            time={time}
            playing={playing}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#12121a] via-[#09090f] to-black" />
        )}
        {broll && brollAsset && brollUrl ? (
          <MediaLayer
            key={`broll-${broll.id}-${brollUrl}`}
            item={broll}
            asset={brollAsset}
            url={brollUrl}
            time={time}
            playing={playing}
          />
        ) : null}
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10"
        style={{ background: look.overlay }}
      />
      {timeline.look.letterbox ? (
        <>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[7%] bg-black" />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[7%] bg-black" />
        </>
      ) : null}

      <CaptionOverlay timeline={timeline} time={time} />
    </div>
  )
}
