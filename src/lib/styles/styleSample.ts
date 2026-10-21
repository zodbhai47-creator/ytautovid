import type {
  CaptionStyle,
  GraphicItem,
  Timeline,
  Track,
  VideoItem,
  Word,
} from '@/types/timeline'
import type { EditStyle } from '@/types/style'
import { buildCaptions } from '@/lib/captions'
import { GRAPHIC_ENTER, GRAPHIC_BOXES } from '@/lib/pipeline/graphicLayout'
import { styleMotion, styleTransition } from '@/lib/pipeline/styleMotions'
import { configFromStyle } from '@/lib/styleConfig'

export const SAMPLE_DURATION = 10

const SCRIPT = [
  'Every', 'frame', 'earns', 'attention', 'when', 'the', 'rhythm', 'feels',
  'intentional', 'and', 'the', 'story', 'moves', 'with', 'confidence', 'and', 'clarity',
]

function sampleSize(style: EditStyle): { width: number; height: number; scale: number } {
  if (style.aspect === '9:16') return { width: 540, height: 960, scale: 0.5 }
  if (style.aspect === '1:1') return { width: 540, height: 540, scale: 0.5 }
  if (style.aspect === '4:5') return { width: 540, height: 675, scale: 0.5 }
  return { width: 960, height: 540, scale: 0.5 }
}

function scaledCaption(style: EditStyle, scale: number): CaptionStyle {
  const caption = structuredClone(style.captions)
  caption.size = Math.max(12, Math.round(caption.size * scale))
  caption.stroke = Math.max(0, Math.round(caption.stroke * scale))
  if (caption.shadow) caption.shadow = Math.max(0, Math.round(caption.shadow * scale))
  if (caption.bg) {
    caption.bg.padding = Math.max(2, Math.round(caption.bg.padding * scale))
    caption.bg.radius = Math.max(2, Math.round(caption.bg.radius * scale))
  }
  return caption
}

function baseTransform(): VideoItem['transform'] {
  return { x: 0.5, y: 0.5, scale: 1, rotation: 0 }
}

function mainTrack(style: EditStyle, config: ReturnType<typeof configFromStyle>): Track {
  const beat = Math.min(4.6, Math.max(1.6, style.pacing.avgBeat))
  const count = Math.max(2, Math.ceil(SAMPLE_DURATION / beat))
  const length = SAMPLE_DURATION / count
  const items: VideoItem[] = []
  for (let index = 0; index < count; index += 1) {
    const camera = styleMotion(config, index)
    items.push({
      id: `sample-main-${index + 1}`,
      assetId: `sample-main-${index + 1}`,
      start: Number((index * length).toFixed(3)),
      end: Number(((index + 1) * length).toFixed(3)),
      srcIn: 0,
      speed: 1,
      volume: 0,
      transform: baseTransform(),
      motion: camera.motion,
      transitionIn: styleTransition(config, index),
    })
  }
  return { id: 'main', type: 'main', items }
}

function brollTrack(style: EditStyle, config: ReturnType<typeof configFromStyle>): Track {
  const windows = style.brollDensity < 0.35 ? 1 : style.brollDensity < 0.65 ? 2 : 3
  const length = 0.7 + style.brollDensity * 1.1
  const items: VideoItem[] = []
  for (let index = 0; index < windows; index += 1) {
    const start = 1.15 + index * 2.55
    const image = index % 2 === 1
    const camera = styleMotion(config, index + 14, image)
    items.push({
      id: `sample-broll-${index + 1}`,
      assetId: `sample-broll-${index + 1}`,
      start: Number(start.toFixed(3)),
      end: Number(Math.min(SAMPLE_DURATION - 0.2, start + length).toFixed(3)),
      srcIn: 0,
      speed: 1,
      volume: 0,
      transform: baseTransform(),
      motion: camera.motion,
      kenBurns: camera.kenBurns,
      transitionIn: styleTransition(config, index + 1),
    })
  }
  return { id: 'broll', type: 'broll', items }
}

function graphicTrack(style: EditStyle): Track | null {
  if (!style.enabledGraphics.includes('lowerThird')) return null
  const template = 'lowerThird' as const
  const item: GraphicItem = {
    id: 'sample-lower-third',
    template,
    props: {
      title: style.name,
      subtitle: `${style.pacing.avgBeat.toFixed(1)}s beats · ${Math.round(style.brollDensity * 100)}% B-roll`,
      tag: 'STYLE PREVIEW',
      accent: style.accent,
    },
    box: GRAPHIC_BOXES[style.aspect][template],
    start: 1.2,
    end: 4.4,
    animIn: GRAPHIC_ENTER[template].animIn,
    animOut: GRAPHIC_ENTER[template].animOut,
  }
  return { id: 'graphics', type: 'graphics', items: [item] }
}

function sampleWords(): Word[] {
  const words: Word[] = []
  let cursor = 0.15
  for (const text of SCRIPT) {
    words.push({ text, start: cursor, end: cursor + 0.38, confidence: 0.99 })
    cursor += 0.54
  }
  return words
}

/** A deterministic ten-second timeline used only by the Style Studio preview. */
export function buildStyleSampleTimeline(style: EditStyle): Timeline {
  const { width, height, scale } = sampleSize(style)
  const config = configFromStyle(style)
  const words = sampleWords()
  const graphics = graphicTrack(style)
  const tracks: Track[] = [mainTrack(style, config), brollTrack(style, config)]
  if (graphics) tracks.push(graphics)

  return {
    version: 1,
    fps: 30,
    width,
    height,
    aspect: style.aspect,
    duration: SAMPLE_DURATION,
    tracks,
    captions: {
      enabled: true,
      groups: buildCaptions(words, scaledCaption(style, scale)).groups,
      style: scaledCaption(style, scale),
    },
    audio: {
      voice: { assetId: 'sample-voice', gainDb: 0 },
      sfx: [],
      normalizeLufs: -16,
    },
    look: { ...style.look },
    words,
  }
}
