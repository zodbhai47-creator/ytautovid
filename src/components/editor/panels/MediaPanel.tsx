import { AudioLines, Film, Image as ImageIcon, Layers, Music, Sparkles } from 'lucide-react'
import type { AssetRef, Project, Timeline } from '@/types/timeline'
import type { TimelineMedia } from '@/hooks/useTimelineMedia'
import { addAssetClip, addSfx, setMusic } from '@/lib/editor/mediaActions'
import { useEditorStore } from '@/stores/editorStore'
import { useToast } from '@/components/ui'
import { cn, formatTime } from '@/lib/utils'
import { MiniButton, PanelEmpty, PanelTitle } from './PanelParts'

interface MediaPanelProps {
  project: Project
  timeline: Timeline
  media: TimelineMedia
}

const kindIcon = {
  video: Film,
  image: ImageIcon,
  audio: AudioLines,
} as const

export function MediaPanel({ project, timeline, media }: MediaPanelProps) {
  const toast = useToast()
  const assets = project.assets

  const apply = (next: Project, message: string) => {
    useEditorStore.getState().applyProject(next)
    toast({ title: message, variant: 'success' })
  }

  const addVisual = (asset: AssetRef, type: 'main' | 'broll') => {
    const at = useEditorStore.getState().playhead
    const result = addAssetClip(project, asset, type, at)
    apply(result.project, `Added to ${type === 'main' ? 'Main' : 'B-roll'} at ${formatTime(at)}`)
  }

  const applyMusic = (asset: AssetRef) => apply(setMusic(project, asset), 'Music track updated')
  const applySfx = (asset: AssetRef) => {
    const at = useEditorStore.getState().playhead
    apply(addSfx(project, asset, at), `SFX cue added at ${formatTime(at)}`)
  }

  return (
    <div>
      <PanelTitle
        title="Media"
        detail="Every upload and generated audio file in this project. Add clips at the playhead."
      />
      {assets.length === 0 ? (
        <PanelEmpty
          icon={<Layers className="h-4 w-4" />}
          title="No media yet"
          detail="Upload source footage on the project page, then return to edit."
        />
      ) : (
        <div className="space-y-2">
          {assets.map((asset) => {
            const name = media.stored[asset.id]?.name ?? asset.credit?.title ?? `Asset ${asset.id.slice(0, 5)}`
            const thumb =
              media.stored[asset.id]?.thumbnail ??
              asset.posterUrl ??
              (asset.kind === 'image' ? media.urls[asset.id] : undefined)
            const Icon = kindIcon[asset.kind]
            return (
              <div
                key={asset.id}
                className="overflow-hidden rounded-lg border border-line/80 bg-panel-alt/60 transition hover:border-line-bright"
              >
                <div className="flex gap-2.5 p-2">
                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md border border-white/10 bg-black/50">
                    {thumb ? (
                      <img src={thumb} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className={cn('flex h-full w-full items-center justify-center', asset.kind === 'audio' ? 'text-accent-soft' : 'text-content-faint')}>
                        <Icon className="h-4 w-4" aria-hidden />
                      </div>
                    )}
                    <span className="absolute bottom-0.5 right-0.5 rounded bg-black/75 px-1 py-px font-mono text-[8px] text-white/80">
                      {asset.duration ? formatTime(asset.duration) : asset.kind}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-semibold text-content" title={name}>
                      {name}
                    </p>
                    <p className="mt-0.5 text-[10px] capitalize text-content-faint">
                      {asset.kind} · {asset.origin}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {asset.kind !== 'audio' ? (
                        <>
                          <MiniButton onClick={() => addVisual(asset, 'broll')}>
                            <Layers className="h-3 w-3" aria-hidden /> B-roll
                          </MiniButton>
                          <MiniButton onClick={() => addVisual(asset, 'main')}>
                            <Film className="h-3 w-3" aria-hidden /> Main
                          </MiniButton>
                        </>
                      ) : (
                        <>
                          <MiniButton onClick={() => applyMusic(asset)}>
                            <Music className="h-3 w-3" aria-hidden /> Music
                          </MiniButton>
                          <MiniButton onClick={() => applySfx(asset)}>
                            <Sparkles className="h-3 w-3" aria-hidden /> SFX
                          </MiniButton>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
      <p className="mt-3 rounded-lg border border-line/60 bg-panel-alt/40 px-2.5 py-2 text-[10px] leading-relaxed text-content-faint">
        Voice track: {timeline.audio.voice.assetId ? 'connected' : 'missing'}. Music and SFX are mixed into export;
        preview plays the voice master.
      </p>
    </div>
  )
}
