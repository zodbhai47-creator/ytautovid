import { useState } from 'react'
import { Loader2, RefreshCw, Wand2 } from 'lucide-react'
import type { Project, VideoItem } from '@/types/timeline'
import type { VisualTrackType } from '@/lib/editor/timelineOps'
import { isVideoItem, itemsOf } from '@/lib/editor/timelineOps'
import { beatForClip, repickClip } from '@/lib/editor/stockActions'
import { useEditorStore } from '@/stores/editorStore'
import { useToast } from '@/components/ui'
import { formatTime } from '@/lib/utils'
import { InspectorButton, InspectorSection, NumberField } from './InspectorParts'
import { MotionEditor } from './MotionEditor'
import { TransitionEditor } from './TransitionEditor'
import { KenBurnsEditor } from './KenBurnsEditor'
import { CreditEditor } from './CreditEditor'

interface VideoInspectorProps {
  project: Project
  item: VideoItem
  trackType: VisualTrackType
  onReplace: (item: VideoItem) => void
}

export function VideoInspector({ project, item, trackType, onReplace }: VideoInspectorProps) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState<string | null>(null)
  const asset = project.assets.find((entry) => entry.id === item.assetId)
  const beat = beatForClip(project, item)
  const sourceLabel = asset?.credit?.title ?? asset?.id ?? 'Missing media'

  const setTransform = (key: 'x' | 'y' | 'scale' | 'rotation', value: number) => {
    useEditorStore.getState().updateItem(item.id, (draft) => {
      if (isVideoItem(draft)) draft.transform[key] = value
    }, { mergeKey: `transform:${item.id}:${key}` })
  }

  const setNumber = (key: 'speed' | 'volume', value: number) => {
    useEditorStore.getState().updateItem(item.id, (draft) => {
      if (isVideoItem(draft)) draft[key] = value
    }, { mergeKey: `${key}:${item.id}` })
  }

  const repick = async () => {
    setBusy(true)
    setError(null)
    try {
      const latest = useEditorStore.getState().project
      if (!latest?.timeline) throw new Error('Timeline is not loaded.')
      const current = latest.timeline.tracks
        .flatMap((track) => itemsOf(track))
        .find((entry): entry is VideoItem => entry.id === item.id && 'assetId' in entry)
      if (!current) throw new Error('This clip no longer exists.')
      const next = await repickClip(latest, current, setProgress)
      useEditorStore.getState().applyProject(next)
      toast({ title: 'Re-picked with AI', description: 'Searched and vision-verified this beat only.', variant: 'success' })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Re-pick failed.')
    } finally {
      setBusy(false)
      setProgress('')
    }
  }

  return (
    <>
      <InspectorSection title={trackType === 'main' ? 'Main clip' : 'B-roll clip'}>
        <p className="truncate text-[11px] font-semibold text-content" title={sourceLabel}>{sourceLabel}</p>
        <p className="mt-0.5 font-mono text-[9px] text-content-faint">
          {formatTime(item.start)} → {formatTime(item.end)} · {formatTime(item.end - item.start)}
        </p>
        {beat ? <p className="mt-2 line-clamp-2 border-l-2 border-accent/40 pl-2 text-[10px] italic leading-relaxed text-content-muted">“{beat.narration}”</p> : null}
        {trackType === 'broll' ? (
          <div className="mt-2 flex flex-wrap gap-1">
            <InspectorButton onClick={() => onReplace(item)} disabled={busy}>
              <RefreshCw className="h-3 w-3" aria-hidden /> Replace
            </InspectorButton>
            <InspectorButton onClick={() => void repick()} disabled={busy || !beat}>
              {busy ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> : <Wand2 className="h-3 w-3" aria-hidden />}
              Re-pick with AI
            </InspectorButton>
          </div>
        ) : null}
        {busy && progress ? <p className="mt-2 text-[9px] text-accent-soft">{progress}</p> : null}
        {error ? <p className="mt-2 rounded border border-danger/30 bg-danger/10 px-2 py-1 text-[9px] text-danger">{error}</p> : null}
      </InspectorSection>

      <InspectorSection title="Transform">
        <div className="grid grid-cols-4 gap-1.5">
          <NumberField label="X" value={item.transform.x} min={0} max={1} step={0.01} onChange={(v) => setTransform('x', v)} />
          <NumberField label="Y" value={item.transform.y} min={0} max={1} step={0.01} onChange={(v) => setTransform('y', v)} />
          <NumberField label="Scale" value={item.transform.scale} min={0.05} max={4} step={0.01} onChange={(v) => setTransform('scale', v)} />
          <NumberField label="Rotate" value={item.transform.rotation} min={-180} max={180} step={1} suffix="°" onChange={(v) => setTransform('rotation', v)} />
        </div>
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          <NumberField label="Speed" value={item.speed} min={0.25} max={4} step={0.05} suffix="×" onChange={(v) => setNumber('speed', v)} />
          <NumberField label="Volume" value={item.volume} min={0} max={1} step={0.05} onChange={(v) => setNumber('volume', v)} />
        </div>
      </InspectorSection>

      <InspectorSection title="Motions">
        <MotionEditor item={item} />
      </InspectorSection>

      <InspectorSection title="Transitions">
        <TransitionEditor item={item} />
      </InspectorSection>

      <InspectorSection title="Ken Burns">
        <KenBurnsEditor item={item} />
      </InspectorSection>

      <InspectorSection title="Credit">
        <CreditEditor project={project} assetId={item.assetId} />
      </InspectorSection>
    </>
  )
}
