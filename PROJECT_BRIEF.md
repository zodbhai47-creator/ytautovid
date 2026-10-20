# PROJECT BRIEF — AutoEdit Studio

You are building AutoEdit Studio: a private, professional, browser-based auto video editor.
User uploads raw video (+ optional voiceover) → picks a style → app transcribes, plans the edit
with AI, fetches matching free/public-domain footage, builds a timeline with captions, motion
graphics, maps, music and optional SFX → user previews, edits manually (CapCut-style), exports MP4.

## Stack (use only these unless asked)
- Vite + React 18 + TypeScript (strict) + Tailwind CSS 3 + react-router-dom 6
- zustand (state + undo/redo), zod (schema validation), idb (IndexedDB wrapper), nanoid
- mediabunny (decode, frame extraction, MP4/WebM export via WebCodecs)
- d3-geo + topojson-client + world-atlas + us-atlas (map animations, no map tiles, no keys)
- @fontsource/montserrat (weights 600/700/800/900) — bundled so canvas text renders reliably
- lucide-react (icons)
- Backend: Vercel serverless functions in /api (TypeScript, Node runtime). No other server.

> Note (Phase 1 implementation): the Vite scaffold installed current stable tooling —
> React 19, Vite 8, TypeScript 6. API surface used by this project is identical; see
> docs/PROGRESS.md → Deviations.

## Design (UI must look like a premium pro tool, not a template)
- Dark cinematic: background #07070a, panels #101017 / #15151f, borders #2a2a3a
- Accent neon purple #A855F7 (hover #C084FC), success #84CC16, error #F43F5E
- Font: Montserrat everywhere (UI 500/600, headings 800). Monospace: JetBrains Mono for timecodes.
- Rounded-xl panels, subtle 1px borders, soft glow on primary buttons, no clutter.
- Every async action shows progress, and every error shows a readable message + Retry button.
- Keyboard accessible, visible focus rings, aria-labels on icon buttons.

## Pages
/login (password gate) · / (Dashboard: new project + recent) · /project/:id (generate progress)
/editor/:id (manual editor) · /library · /styles (Style Studio) · /settings (API keys + cascade)

## Hard rules
1. The HyperMotion Timeline JSON (see Data Model) is the single source of truth.
2. Preview and export use the SAME function: renderFrame(ctx, timeline, t, frameSources).
3. All animation is a pure function of time t. No setTimeout, CSS transitions or framer-motion
   inside the video canvas. (UI chrome may use CSS transitions.)
4. Stock B-roll clips: max 5.5 s each, min 1.2 s. Split longer beats into multiple clips.
5. Allowed licences only: PD, CC0, Pexels License, Pixabay License, CC-BY (credit required).
   Reject NC, ND, SA, and unknown. Save attribution for every used asset → credits.txt.
6. Captions default: Montserrat 800, 46 px at 1080p 16:9 (64 px for 9:16), white, 6 px black
   stroke, max 2 lines, max 32 chars per line, position 82% from top (16:9) / 70% (9:16),
   hard cut between groups — NO bounce, pop, or scale animation. Optional active-word color only.
7. SFX default OFF. When ON, only on real transitions/graphic entries, max 1 per 8 s, -18 dB.
8. Motion style default: clean. Fades, slides and wipes with easeOutCubic, 8–14 frames.
   No bouncy/elastic easing unless a style explicitly enables it.
9. API keys never in frontend code or VITE_ env vars. Browser calls /api/*. User override keys
   from Settings are stored in localStorage and sent in header x-ae-keys over HTTPS only.
10. Every AI response is validated with zod. On failure: 1 repair retry, then show the error.
11. Small files (< 300 lines), typed everything, no `any` except at API boundaries.
12. After every task: run `npm run build` and fix all errors before saying "done".
13. Keep docs/PROGRESS.md updated: what's done, what's next, known issues.

## Data Model

```ts
// src/types/timeline.ts — the HyperMotion Timeline. Times are in SECONDS (number).
export type Aspect = '16:9' | '9:16' | '1:1' | '4:5';

export interface Project {
  id: string; name: string; createdAt: number; updatedAt: number;
  mode: 'talking-head' | 'voiceover';
  styleId: string;
  status: 'draft' | 'generating' | 'ready' | 'error';
  pipeline: Record<PipelineStep, { status: 'todo' | 'running' | 'done' | 'error'; error?: string; data?: unknown }>;
  timeline?: Timeline;
  assets: AssetRef[];           // uploaded + downloaded media (blobs live in IndexedDB)
  exports: { id: string; createdAt: number; blobKey: string; format: 'mp4' | 'webm' }[];
}
export type PipelineStep = 'ingest' | 'audio' | 'transcribe' | 'cuts' | 'director'
  | 'search' | 'verify' | 'assemble' | 'validate';

export interface AssetRef {
  id: string; kind: 'video' | 'image' | 'audio';
  origin: 'upload' | 'stock' | 'bundled';
  blobKey?: string;                 // IndexedDB key once downloaded
  url?: string;                     // remote URL (stock)
  width?: number; height?: number; duration?: number;
  credit?: Credit;
}
export interface Credit {
  source: 'pexels' | 'pixabay' | 'wikimedia' | 'nasa' | 'archive' | 'loc' | 'openverse' | 'flickr';
  title: string; author: string; license: string; licenseUrl?: string; pageUrl: string;
}

export interface Timeline {
  version: 1;
  fps: 30 | 60; width: number; height: number; aspect: Aspect;
  duration: number;
  tracks: Track[];                  // render order = array order (first = bottom)
  captions: CaptionTrack;
  audio: AudioMix;
  look: Look;
  words: Word[];                    // transcript, timeline-time (after cuts)
}
export interface Word { text: string; start: number; end: number; confidence: number; emphasis?: boolean }

export type Track =
  | { id: string; type: 'main'; items: VideoItem[] }       // raw footage
  | { id: string; type: 'broll'; items: VideoItem[] }      // stock / images
  | { id: string; type: 'graphics'; items: GraphicItem[] }
  | { id: string; type: 'maps'; items: MapItem[] };

export interface BaseItem { id: string; start: number; end: number; locked?: boolean }

export interface VideoItem extends BaseItem {
  assetId: string;
  srcIn: number;                    // seconds into source
  speed: number;                    // 1 = normal
  volume: number;                   // 0..1 (b-roll usually 0)
  transform: { x: number; y: number; scale: number; rotation: number }; // x/y = 0..1 center
  motion: Motion[];                 // camera skills over the item
  transitionIn?: Transition; transitionOut?: Transition;
  kenBurns?: { from: Rect; to: Rect };                     // for still images
  beatId?: string;                  // links back to Edit Plan beat (for "re-pick")
}
export interface Rect { x: number; y: number; w: number; h: number }  // normalized 0..1

export type Motion =
  | { kind: 'punchIn'; at: number; scale: number; dur: number }
  | { kind: 'zoom'; from: number; to: number; ease: Ease }
  | { kind: 'pan'; from: { x: number; y: number }; to: { x: number; y: number }; ease: Ease }
  | { kind: 'shake'; at: number; dur: number; amp: number }
  | { kind: 'dutch'; angle: number };
export type Ease = 'linear' | 'easeOutCubic' | 'easeInOutCubic' | 'easeOutExpo';

export interface Transition {
  kind: 'cut' | 'fade' | 'dip-black' | 'dip-white' | 'slide-left' | 'slide-up'
      | 'whip' | 'zoom-through' | 'wipe' | 'blur';
  dur: number;
}

export interface GraphicItem extends BaseItem {
  template: GraphicTemplate;
  props: Record<string, string | number | string[]>;   // text, numbers, colors per template
  box: Rect;                        // position/size on canvas, draggable in editor
  animIn: 'fade' | 'slide-up' | 'slide-left' | 'wipe' | 'type' | 'none';
  animOut: 'fade' | 'slide-down' | 'wipe' | 'none';
}
export type GraphicTemplate =
  | 'lowerThird' | 'kineticTitle' | 'chapterTitle' | 'quoteCard' | 'statCounter'
  | 'bulletList' | 'timeline' | 'barCompare' | 'callout' | 'progressBar'
  | 'highlightBox' | 'splitScreen' | 'dateStamp' | 'sourceTag' | 'subscribeCta';

export interface MapItem extends BaseItem {
  projection: 'mercator' | 'naturalEarth' | 'globe';
  theme: 'dark' | 'light' | 'parchment';
  camera: { t: number; center: [number, number]; zoom: number }[];   // keyframes, [lng, lat]
  highlight: { name: string; color: string; at: number }[];          // country/state names
  pins: { lng: number; lat: number; label: string; at: number }[];
  routes: { from: [number, number]; to: [number, number]; at: number; dur: number; dashed?: boolean }[];
}

export interface CaptionTrack {
  enabled: boolean;
  groups: { id: string; start: number; end: number; wordIdx: [number, number] }[];
  style: CaptionStyle;
}
export interface CaptionStyle {
  font: string; weight: number; size: number;          // px at output resolution
  color: string; activeColor?: string;                 // active-word highlight (optional)
  stroke: number; strokeColor: string;
  bg?: { color: string; opacity: number; radius: number; padding: number };
  shadow?: number;
  posY: number;                                        // 0..1 from top
  maxLines: 1 | 2; maxChars: number; maxWords: number;
  case: 'normal' | 'upper';
  animation: 'none' | 'fade';                          // default 'none' (hard cut)
}

export interface AudioMix {
  voice: { assetId: string; gainDb: number };
  music?: { assetId: string; gainDb: number; duck: { amountDb: number; attack: number; release: number } };
  sfx: { id: string; assetId: string; at: number; gainDb: number }[];
  normalizeLufs: -14 | -16;
}

export interface Look {
  grade: 'none' | 'warm' | 'cool' | 'teal-orange' | 'bw' | 'vintage' | 'punchy' | 'matte';
  vignette: number; grain: number;                      // 0..1
  letterbox: boolean;
}

// src/types/style.ts — a saved editing style (preset)
export interface EditStyle {
  id: string; name: string; builtIn: boolean;
  aspect: Aspect;
  pacing: { avgBeat: number; maxBroll: number; silenceCut: number; removeFillers: boolean };
  brollDensity: number;            // 0..1 share of runtime covered by b-roll
  graphicsDensity: 'low' | 'medium' | 'high';
  enabledGraphics: GraphicTemplate[];
  maps: boolean;
  motion: { punchIns: boolean; punchInEvery: number; zoomDrift: boolean; shake: boolean; whip: boolean };
  transitions: Transition['kind'][];
  captions: CaptionStyle;
  look: Look;
  music: { mood: string; gainDb: number; duckDb: number } | null;
  sfx: { enabled: boolean; pack: 'subtle' | 'cinematic' };
  accent: string;                  // graphics accent color
  directorNotes: string;           // free text added to the AI prompt
}
```
