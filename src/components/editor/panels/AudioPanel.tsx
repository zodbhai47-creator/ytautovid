import { Music, Sparkles, Trash2, Volume2 } from 'lucide-react'
import type { AssetRef, Project, Timeline } from '@/types/timeline'
import type { TimelineMedia } from '@/hooks/useTimelineMedia'
import { addSfx, removeMusic, setMusic } from '@/lib/editor/mediaActions'
import { useEditorStore } from '@/stores/editorStore'
import { Slider, useToast } from '@/components/ui'
import { formatTime } from '@/lib/utils'
import { MiniButton, PanelEmpty, PanelTitle } from './PanelParts'

interface AudioPanelProps {
  project: Project
  timeline: Timeline
  media: TimelineMedia
  mode: 'music' | 'sfx'
}

function assetName(asset: AssetRef, media: TimelineMedia): string {
  return media.stored[asset.id]?.name ?? asset.credit?.title ?? `Audio ${asset.id.slice(0, 5)}`
}

export function AudioPanel({ project, timeline, media, mode }: AudioPanelProps) {
  const toast = useToast()
  const audio = project.assets.filter((asset) => asset.kind === 'audio')
  const music = timeline.audio.music
  const musicAsset = music ? project.assets.find((asset) => asset.id === music.assetId) : undefined

  const apply = (next: Project, title: string) => {
    useEditorStore.getState().applyProject(next)
    toast({ title, variant: 'success' })
  }

  const setGain = (value: number) => {
    useEditorStore.getState().updateTimeline(
      (draft) => {
        if (draft.audio.music) draft.audio.music.gainDb = value
      },
      { mergeKey: 'music-gain' },
    )
  }

  const removeCue = (id: string) => {
    useEditorStore.getState().updateTimeline((draft) => {
      draft.audio.sfx = draft.audio.sfx.filter((cue) => cue.id !== id)
    })
    toast({ title: 'SFX cue removed', variant: 'info' })
  }

  return (
    <div>
      <PanelTitle
        title={mode === 'music' ? 'Music' : 'Sound effects'}
        detail={
          mode === 'music'
            ? 'One music bed with speech ducking. Choose any audio file in the project.'
            : 'Place short sounds at the playhead. Each cue has its own gain in the Inspector.'
        }
      />
      {audio.length === 0 ? (
        <PanelEmpty
          icon={mode === 'music' ? <Music className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
          title="No audio assets"
          detail="Upload music or SFX on the project page, then return here."
        />
      ) : (
        <div className="space-y-2">
          {audio.map((asset) => {
            const active = music?.assetId === asset.id
            return (
              <div
                key={asset.id}
                className={`flex items-center gap-2 rounded-lg border p-2 ${
                  active ? 'border-accent/40 bg-accent/10' : 'border-line/80 bg-panel-alt/50'
                }`}
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/5 text-accent-soft">
                  {mode === 'music' ? <Music className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold text-content">{assetName(asset, media)}</p>
                  <p className="text-[9px] text-content-faint">{asset.duration ? formatTime(asset.duration) : 'audio'}</p>
                </div>
                <MiniButton
                  active={active}
                  onClick={() => {
                    if (mode === 'music') {
                      if (active) {
                        apply(removeMusic(project), 'Music removed')
                      } else {
                        apply(setMusic(project, asset), 'Music track set')
                      }
                    } else {
                      apply(addSfx(project, asset, useEditorStore.getState().playhead), 'SFX cue added')
                    }
                  }}
                >
                  {mode === 'music' ? (active ? 'Remove' : 'Use') : 'Add'}
                </MiniButton>
              </div>
            )
          })}
        </div>
      )}

      {mode === 'music' && music ? (
        <div className="mt-4 rounded-lg border border-line/70 bg-panel-alt/50 p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold text-content">
            <Volume2 className="h-3.5 w-3.5 text-accent-soft" aria-hidden />
            {musicAsset ? assetName(musicAsset, media) : 'Music bed'}
          </div>
          <Slider
            label="Music gain"
            value={music.gainDb}
            min={-36}
            max={6}
            step={1}
            suffix=" dB"
            onChange={setGain}
          />
          <p className="mt-2 text-[10px] text-content-faint">
            Ducks {music.duck.amountDb} dB under speech. Edit ducking and loudness in Customize → Audio.
          </p>
        </div>
      ) : null}

      {mode === 'sfx' ? (
        <div className="mt-4">
          <h4 className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-content-muted">Cues</h4>
          {timeline.audio.sfx.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line/70 px-3 py-3 text-[10px] text-content-faint">
              No SFX cues yet.
            </p>
          ) : (
            <div className="space-y-1">
              {timeline.audio.sfx.map((cue) => {
                const asset = project.assets.find((entry) => entry.id === cue.assetId)
                return (
                  <div key={cue.id} className="flex items-center gap-2 rounded-md border border-line/70 bg-panel-alt/40 px-2 py-1.5">
                    <span className="font-mono text-[9px] text-content-faint">{formatTime(cue.at)}</span>
                    <span className="min-w-0 flex-1 truncate text-[10px] text-content">
                      {asset ? assetName(asset, media) : 'Missing audio'}
                    </span>
                    <span className="font-mono text-[9px] text-content-faint">{cue.gainDb} dB</span>
                    <button
                      type="button"
                      onClick={() => removeCue(cue.id)}
                      aria-label="Remove SFX cue"
                      className="rounded p-1 text-content-faint hover:bg-danger/15 hover:text-danger"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
