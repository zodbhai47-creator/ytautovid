// The HyperMotion Timeline — the single source of truth for preview, editing and export.
// All times are in SECONDS.

export type Aspect = '16:9' | '9:16' | '1:1' | '4:5'

export type PipelineStep =
  | 'ingest'
  | 'audio'
  | 'transcribe'
  | 'cuts'
  | 'director'
  | 'search'
  | 'verify'
  | 'assemble'
  | 'validate'

export interface StyleOverrides {
  accent?: string
  graphicsDensity?: 'low' | 'medium' | 'high'
  maps?: boolean
  avgBeat?: number
  maxBroll?: number
  silenceCut?: number
  removeFillers?: boolean
  brollDensity?: number
  musicGainDb?: number
  duckAmountDb?: number
  normalizeLufs?: -14 | -16
}

export interface Project {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  mode: 'talking-head' | 'voiceover'
  styleId: string
  status: 'draft' | 'generating' | 'ready' | 'error'
  pipeline: Record<PipelineStep, { status: 'todo' | 'running' | 'done' | 'error'; error?: string; data?: unknown }>
  timeline?: Timeline
  assets: AssetRef[] // uploaded + downloaded media (blobs live in IndexedDB)
  exports: {
    id: string
    createdAt: number
    blobKey: string
    format: 'mp4' | 'webm'
    /** Encoded file size when recorded; older exports fall back to the stored blob. */
    size?: number
  }[]
  styleOverrides?: StyleOverrides
}

export interface AssetRef {
  id: string
  kind: 'video' | 'image' | 'audio'
  origin: 'upload' | 'stock' | 'bundled'
  blobKey?: string // IndexedDB key once downloaded
  url?: string // remote URL (stock)
  posterUrl?: string // stock thumbnail used while a remote video loads
  width?: number
  height?: number
  duration?: number
  credit?: Credit
}

export interface Credit {
  source: 'pexels' | 'pixabay' | 'wikimedia' | 'nasa' | 'archive' | 'loc' | 'openverse' | 'flickr'
  title: string
  author: string
  license: string
  licenseUrl?: string
  pageUrl: string
}

export type TrackKey =
  | 'graphics'
  | 'maps'
  | 'broll'
  | 'main'
  | 'captions'
  | 'voice'
  | 'music'
  | 'sfx'

/** Per-track editor state. Lives in the timeline so hide/mute/lock survive reloads. */
export interface TrackState {
  locked?: boolean
  hidden?: boolean
  muted?: boolean
}

export interface Timeline {
  version: 1
  fps: 30 | 60
  width: number
  height: number
  aspect: Aspect
  duration: number
  tracks: Track[] // render order = array order (first = bottom)
  captions: CaptionTrack
  audio: AudioMix
  look: Look
  words: Word[] // transcript, timeline-time (after cuts)
  trackState?: Partial<Record<TrackKey, TrackState>>
}

export interface Word {
  text: string
  start: number
  end: number
  confidence: number
  emphasis?: boolean
}

export type Track =
  | { id: string; type: 'main'; items: VideoItem[] } // raw footage
  | { id: string; type: 'broll'; items: VideoItem[] } // stock / images
  | { id: string; type: 'graphics'; items: GraphicItem[] }
  | { id: string; type: 'maps'; items: MapItem[] }

export interface BaseItem {
  id: string
  start: number
  end: number
  locked?: boolean
}

export interface VideoItem extends BaseItem {
  assetId: string
  srcIn: number // seconds into source
  speed: number // 1 = normal
  volume: number // 0..1 (b-roll usually 0)
  transform: { x: number; y: number; scale: number; rotation: number } // x/y = 0..1 center
  motion: Motion[] // camera skills over the item
  transitionIn?: Transition
  transitionOut?: Transition
  kenBurns?: { from: Rect; to: Rect } // for still images
  beatId?: string // links back to Edit Plan beat (for "re-pick")
  /** Vision confidence. Low means no candidate reached 0.75 and this is the best fallback. */
  confidence?: 'high' | 'low'
  verifyScore?: number
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
} // normalized 0..1

export type Motion =
  | { kind: 'punchIn'; at: number; scale: number; dur: number }
  | { kind: 'zoom'; from: number; to: number; ease: Ease }
  | { kind: 'pan'; from: { x: number; y: number }; to: { x: number; y: number }; ease: Ease }
  | { kind: 'shake'; at: number; dur: number; amp: number }
  | { kind: 'dutch'; angle: number }

export type Ease = 'linear' | 'easeOutCubic' | 'easeInOutCubic' | 'easeOutExpo'

export interface Transition {
  kind:
    | 'cut'
    | 'fade'
    | 'dip-black'
    | 'dip-white'
    | 'slide-left'
    | 'slide-up'
    | 'whip'
    | 'zoom-through'
    | 'wipe'
    | 'blur'
  dur: number
}

export interface GraphicItem extends BaseItem {
  template: GraphicTemplate
  props: Record<string, string | number | string[]> // text, numbers, colors per template
  box: Rect // position/size on canvas, draggable in editor
  animIn: 'fade' | 'slide-up' | 'slide-left' | 'wipe' | 'type' | 'none'
  animOut: 'fade' | 'slide-down' | 'wipe' | 'none'
  /** Editable background plate. Defaults to filled for legacy projects. */
  background?: 'filled' | 'transparent' | 'none'
  backgroundOpacity?: number
}

export type GraphicTemplate =
  | 'lowerThird'
  | 'kineticTitle'
  | 'chapterTitle'
  | 'quoteCard'
  | 'statCounter'
  | 'bulletList'
  | 'timeline'
  | 'barCompare'
  | 'callout'
  | 'progressBar'
  | 'highlightBox'
  | 'splitScreen'
  | 'dateStamp'
  | 'sourceTag'
  | 'subscribeCta'

export interface MapItem extends BaseItem {
  projection: 'mercator' | 'naturalEarth' | 'globe'
  theme: 'dark' | 'light' | 'parchment'
  camera: { t: number; center: [number, number]; zoom: number }[] // keyframes, [lng, lat]
  highlight: { name: string; color: string; at: number }[] // country/state names
  pins: { lng: number; lat: number; label: string; at: number }[]
  routes: {
    from: [number, number]
    to: [number, number]
    at: number
    dur: number
    dashed?: boolean
  }[]
}

export interface CaptionTrack {
  enabled: boolean
  groups: { id: string; start: number; end: number; wordIdx: [number, number] }[]
  style: CaptionStyle
}

export interface CaptionStyle {
  font: string
  weight: number
  size: number // px at output resolution
  color: string
  activeColor?: string // active-word highlight (optional)
  stroke: number
  strokeColor: string
  bg?: { color: string; opacity: number; radius: number; padding: number }
  shadow?: number
  posY: number // 0..1 from top
  maxLines: 1 | 2
  maxChars: number
  maxWords: number
  case: 'normal' | 'upper'
  animation: 'none' | 'fade' // default 'none' (hard cut)
}

export interface AudioMix {
  voice: { assetId: string; gainDb: number }
  music?: { assetId: string; gainDb: number; duck: { amountDb: number; attack: number; release: number } }
  sfx: { id: string; assetId: string; at: number; gainDb: number }[]
  normalizeLufs: -14 | -16
}

export interface Look {
  grade: 'none' | 'warm' | 'cool' | 'teal-orange' | 'bw' | 'vintage' | 'punchy' | 'matte'
  vignette: number
  grain: number // 0..1
  letterbox: boolean
}
