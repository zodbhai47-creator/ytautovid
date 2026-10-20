import {
  AudioLines,
  Captions,
  Eye,
  EyeOff,
  Film,
  Layers,
  Lock,
  Map as MapIcon,
  Music,
  Shapes,
  Sparkles,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { TrackKey, TrackState } from '@/types/timeline'
import { useEditorStore } from '@/stores/editorStore'
import { cn } from '@/lib/utils'
import type { TrackRow } from '@/lib/editor/trackConfig'

const ICONS = {
  graphics: Shapes,
  maps: MapIcon,
  broll: Layers,
  main: Film,
  captions: Captions,
  voice: AudioLines,
  music: Music,
  sfx: Sparkles,
} satisfies Record<TrackKey, typeof Eye>

interface TrackHeaderProps {
  row: TrackRow
  state: TrackState | undefined
}

export function TrackHeader({ row, state }: TrackHeaderProps) {
  const Icon = ICONS[row.key]
  const locked = Boolean(state?.locked)
  const hidden = Boolean(state?.hidden)
  const muted = Boolean(state?.muted)
  const toggle = (patch: TrackState) => useEditorStore.getState().setTrackState(row.key, patch)

  return (
    <div
      className={cn(
        'flex h-[34px] items-center gap-1.5 border-b border-line/50 px-2',
        hidden && 'opacity-50',
      )}
    >
      <Icon className={cn('h-3.5 w-3.5 shrink-0', row.tint)} aria-hidden />
      <span className="min-w-0 flex-1 truncate text-[10px] font-bold text-content">{row.label}</span>
      {row.kind === 'audio' ? (
        <button
          type="button"
          onClick={() => toggle({ muted: !muted })}
          aria-label={`${muted ? 'Unmute' : 'Mute'} ${row.label} track`}
          title={muted ? 'Unmute track' : 'Mute track'}
          className={cn(
            'rounded p-1 transition hover:bg-white/10',
            muted ? 'text-danger' : 'text-content-faint hover:text-white',
          )}
        >
          {muted ? <VolumeX className="h-3 w-3" aria-hidden /> : <Volume2 className="h-3 w-3" aria-hidden />}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => toggle({ hidden: !hidden })}
          aria-label={`${hidden ? 'Show' : 'Hide'} ${row.label} track`}
          title={hidden ? 'Show track' : 'Hide track'}
          className={cn(
            'rounded p-1 transition hover:bg-white/10',
            hidden ? 'text-warning' : 'text-content-faint hover:text-white',
          )}
        >
          {hidden ? <EyeOff className="h-3 w-3" aria-hidden /> : <Eye className="h-3 w-3" aria-hidden />}
        </button>
      )}
      <button
        type="button"
        onClick={() => toggle({ locked: !locked })}
        aria-label={`${locked ? 'Unlock' : 'Lock'} ${row.label} track`}
        title={locked ? 'Unlock track' : 'Lock track'}
        className={cn(
          'rounded p-1 transition hover:bg-white/10',
          locked ? 'text-accent-soft' : 'text-content-faint hover:text-white',
        )}
      >
        {locked ? <Lock className="h-3 w-3" aria-hidden /> : <Unlock className="h-3 w-3" aria-hidden />}
      </button>
    </div>
  )
}
