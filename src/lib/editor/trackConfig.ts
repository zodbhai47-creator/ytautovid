import type { TrackKey } from '@/types/timeline'

export interface TrackRow {
  key: TrackKey
  label: string
  kind: 'visual' | 'caption' | 'audio'
  tint: string
  clip: string
}

export const TRACK_ROWS: TrackRow[] = [
  {
    key: 'graphics',
    label: 'Graphics',
    kind: 'visual',
    tint: 'text-fuchsia-300',
    clip: 'border-fuchsia-400/40 bg-fuchsia-500/20',
  },
  {
    key: 'maps',
    label: 'Maps',
    kind: 'visual',
    tint: 'text-sky-300',
    clip: 'border-sky-400/40 bg-sky-500/20',
  },
  {
    key: 'broll',
    label: 'B-roll',
    kind: 'visual',
    tint: 'text-emerald-300',
    clip: 'border-emerald-400/40 bg-emerald-500/20',
  },
  {
    key: 'main',
    label: 'Main',
    kind: 'visual',
    tint: 'text-white/80',
    clip: 'border-white/30 bg-white/15',
  },
  {
    key: 'captions',
    label: 'Captions',
    kind: 'caption',
    tint: 'text-amber-300',
    clip: 'border-amber-400/40 bg-amber-500/20',
  },
  {
    key: 'voice',
    label: 'Voice',
    kind: 'audio',
    tint: 'text-accent-soft',
    clip: 'border-accent/40 bg-accent/20',
  },
  {
    key: 'music',
    label: 'Music',
    kind: 'audio',
    tint: 'text-indigo-300',
    clip: 'border-indigo-400/40 bg-indigo-500/20',
  },
  {
    key: 'sfx',
    label: 'SFX',
    kind: 'audio',
    tint: 'text-rose-300',
    clip: 'border-rose-400/40 bg-rose-500/20',
  },
]

export const TRACK_ROW_HEIGHT = 34
export const TIMELINE_RULER_HEIGHT = 28
export const TIMELINE_BASE_PPS = 26

export function trackKind(key: TrackKey): TrackRow['kind'] {
  return TRACK_ROWS.find((row) => row.key === key)?.kind ?? 'visual'
}
