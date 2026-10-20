import type { Motion, Timeline, Transition, VideoItem, Word } from '@/types/timeline'
import { styleConfig } from '@/lib/styleConfig'
import { TRANSITION_SECONDS } from '@/lib/hm/ease'

export const SAMPLE_CLIPS: {
  label: string
  motion: string
  transition: Transition['kind']
}[] = [
  { label: 'Punch in', motion: 'punchIn · 1.18×', transition: 'cut' },
  { label: 'Zoom drift', motion: 'zoom · 1.0 → 1.22', transition: 'fade' },
  { label: 'Pan across', motion: 'pan · left', transition: 'dip-black' },
  { label: 'Shake', motion: 'shake · 1.2%', transition: 'dip-white' },
  { label: 'Dutch angle', motion: 'dutch · 5°', transition: 'slide-left' },
  { label: 'Ken Burns', motion: 'kenBurns · 1.0 → 1.12', transition: 'slide-up' },
  { label: 'Whip', motion: 'punchIn · 1.24×', transition: 'whip' },
  { label: 'Zoom through', motion: 'zoom · 1.16 → 1.0', transition: 'zoom-through' },
  { label: 'Wipe', motion: 'pan · right', transition: 'wipe' },
  { label: 'Blur', motion: 'shake · 0.8%', transition: 'blur' },
]

const CLIP_SECONDS = 2.2
const FPS = 30

function motionFor(index: number): { motion: Motion[]; kenBurns?: VideoItem['kenBurns'] } {
  switch (index % 10) {
    case 0:
      return { motion: [{ kind: 'punchIn', at: 0.18, scale: 1.18, dur: 0.8 }] }
    case 1:
      return { motion: [{ kind: 'zoom', from: 1, to: 1.22, ease: 'easeInOutCubic' }] }
    case 2:
      return {
        motion: [{ kind: 'pan', from: { x: 0.6, y: 0.5 }, to: { x: 0.4, y: 0.5 }, ease: 'easeOutCubic' }],
      }
    case 3:
      return {
        motion: [
          { kind: 'shake', at: 0.1, dur: 0.8, amp: 0.012 },
          { kind: 'zoom', from: 1.04, to: 1.1, ease: 'linear' },
        ],
      }
    case 4:
      return {
        motion: [
          { kind: 'dutch', angle: 5 },
          { kind: 'zoom', from: 1, to: 1.08, ease: 'linear' },
        ],
      }
    case 5:
      return {
        motion: [],
        kenBurns: {
          from: { x: 0, y: 0, w: 1, h: 1 },
          to: { x: 0.06, y: 0.05, w: 0.88, h: 0.9 },
        },
      }
    case 6:
      return { motion: [{ kind: 'punchIn', at: 0.15, scale: 1.24, dur: 0.65 }] }
    case 7:
      return { motion: [{ kind: 'zoom', from: 1.16, to: 1, ease: 'easeOutCubic' }] }
    case 8:
      return {
        motion: [{ kind: 'pan', from: { x: 0.42, y: 0.5 }, to: { x: 0.58, y: 0.5 }, ease: 'easeInOutCubic' }],
      }
    default:
      return {
        motion: [
          { kind: 'shake', at: 0.1, dur: 0.6, amp: 0.008 },
          { kind: 'zoom', from: 1.02, to: 1.09, ease: 'linear' },
        ],
      }
  }
}

function transition(kind: Transition['kind']): Transition {
  return { kind, dur: kind === 'cut' ? 0 : TRANSITION_SECONDS }
}

export function createSampleTimeline(): Timeline {
  const style = styleConfig('cinematic-story')
  const words: Word[] = []
  const groups: Timeline['captions']['groups'] = []
  const broll: VideoItem[] = []

  SAMPLE_CLIPS.forEach((clip, index) => {
    const start = index * CLIP_SECONDS
    const end = start + CLIP_SECONDS
    const wordStart = words.length
    const tokens = clip.label.toUpperCase().split(' ')
    tokens.forEach((text, tokenIndex) => {
      const at = start + 0.18 + tokenIndex * 0.62
      words.push({
        text,
        start: at,
        end: Math.min(end - 0.05, at + 0.56),
        confidence: 0.99,
      })
    })
    groups.push({
      id: `caption-${index + 1}`,
      start: start + 0.12,
      end,
      wordIdx: [wordStart, words.length - 1],
    })
    const camera = motionFor(index)
    broll.push({
      id: `sample-${index + 1}`,
      assetId: `clip-${index + 1}`,
      start,
      end,
      srcIn: 0,
      speed: 1,
      volume: 0,
      transform: { x: 0.5, y: 0.5, scale: 1, rotation: 0 },
      motion: camera.motion,
      kenBurns: camera.kenBurns,
      transitionIn: transition(clip.transition),
      beatId: `beat-${index + 1}`,
    })
  })

  const base: VideoItem = {
    id: 'base',
    assetId: 'base',
    start: 0,
    end: SAMPLE_CLIPS.length * CLIP_SECONDS,
    srcIn: 0,
    speed: 1,
    volume: 0,
    transform: { x: 0.5, y: 0.5, scale: 1, rotation: 0 },
    motion: [{ kind: 'zoom', from: 1, to: 1.04, ease: 'linear' }],
    transitionIn: { kind: 'cut', dur: 0 },
  }

  return {
    version: 1,
    fps: FPS,
    width: 1280,
    height: 720,
    aspect: '16:9',
    duration: SAMPLE_CLIPS.length * CLIP_SECONDS,
    tracks: [
      { id: 'main', type: 'main', items: [base] },
      { id: 'broll', type: 'broll', items: broll },
    ],
    captions: {
      enabled: true,
      groups,
      style: {
        ...style.caption,
        size: 44,
        activeColor: '#f5d0fe',
        posY: 0.82,
      },
    },
    audio: {
      voice: { assetId: 'voice', gainDb: 0 },
      sfx: [],
      normalizeLufs: -16,
    },
    look: {
      grade: 'teal-orange',
      vignette: 0.32,
      grain: 0.12,
      letterbox: true,
    },
    words,
  }
}
