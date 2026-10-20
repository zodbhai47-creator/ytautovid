import { useEffect, useMemo, useState } from 'react'
import type { Project, Timeline } from '@/types/timeline'
import { styleConfig } from '@/lib/styleConfig'
import { saveCustomStyle } from '@/lib/editor/customStyles'
import { useEditorStore } from '@/stores/editorStore'
import { Button, Drawer, useToast } from '@/components/ui'
import { formatTime } from '@/lib/utils'
import { CustomizeSections } from './CustomizeSections'
import { draftFrom, resetDraft, type Draft } from './customizeDraft'
import { StylePreview } from './StylePreview'

interface CustomizeDrawerProps {
  open: boolean
  onClose: () => void
  project: Project
  timeline: Timeline
  urls: Record<string, string>
}

export function CustomizeDrawer({ open, onClose, project, timeline, urls }: CustomizeDrawerProps) {
  const toast = useToast()
  const [draft, setDraft] = useState<Draft>(() => draftFrom(project, timeline))
  const [styleName, setStyleName] = useState('')
  const [previewTime, setPreviewTime] = useState(0)
  const base = styleConfig(project.styleId)

  useEffect(() => {
    if (!open) return
    setDraft(draftFrom(project, timeline))
    setStyleName(`${base.name} custom`)
    setPreviewTime(useEditorStore.getState().playhead)
    // Snapshot project/timeline when the drawer opens; live edits are in the draft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const previewTimeline = useMemo(() => {
    const next = structuredClone(timeline)
    next.captions.style = { ...draft.caption }
    next.look = { ...draft.look }
    next.audio.normalizeLufs = draft.audio.normalizeLufs
    if (next.audio.music) {
      next.audio.music.gainDb = draft.audio.musicGainDb
      next.audio.music.duck.amountDb = draft.audio.duckAmountDb
    }
    return next
  }, [timeline, draft])

  const commit = () => {
    const store = useEditorStore.getState()
    store.updateTimeline((next) => {
      next.captions.style = structuredClone(draft.caption)
      next.look = structuredClone(draft.look)
      next.audio.normalizeLufs = draft.audio.normalizeLufs
      if (next.audio.music) {
        next.audio.music.gainDb = draft.audio.musicGainDb
        next.audio.music.duck.amountDb = draft.audio.duckAmountDb
      }
    })
    store.setStyleOverrides({
      accent: draft.accent,
      graphicsDensity: draft.graphicsDensity,
      maps: draft.maps,
      avgBeat: draft.pacing.avgBeat,
      maxBroll: draft.pacing.maxBroll,
      silenceCut: draft.pacing.silenceCut,
      removeFillers: draft.pacing.removeFillers,
      brollDensity: draft.pacing.brollDensity,
      musicGainDb: draft.audio.musicGainDb,
      duckAmountDb: draft.audio.duckAmountDb,
      normalizeLufs: draft.audio.normalizeLufs,
    })
  }

  const apply = () => {
    commit()
    toast({ title: 'Customization applied', description: 'The timeline and export now use this look.', variant: 'success' })
    onClose()
  }

  const saveStyle = () => {
    const name = styleName.trim() || `${base.name} custom`
    commit()
    const saved = saveCustomStyle({
      name,
      aspect: timeline.aspect,
      pacing: {
        avgBeat: draft.pacing.avgBeat,
        maxBroll: draft.pacing.maxBroll,
        silenceCut: draft.pacing.silenceCut,
        removeFillers: draft.pacing.removeFillers,
      },
      brollDensity: draft.pacing.brollDensity,
      graphicsDensity: draft.graphicsDensity,
      enabledGraphics: base.enabledGraphics,
      maps: draft.maps,
      motion: { punchIns: true, punchInEvery: 8, zoomDrift: true, shake: false, whip: false },
      transitions: ['cut', 'fade', 'slide-left', 'zoom-through', 'whip'],
      captions: structuredClone(draft.caption),
      look: structuredClone(draft.look),
      music: timeline.audio.music
        ? { mood: 'custom', gainDb: draft.audio.musicGainDb, duckDb: draft.audio.duckAmountDb }
        : null,
      sfx: { enabled: timeline.audio.sfx.length > 0, pack: 'cinematic' },
      accent: draft.accent,
      directorNotes: '',
    })
    toast({ title: `Saved “${saved.name}”`, description: 'Custom styles are stored on this device for future projects.', variant: 'success' })
    onClose()
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Customize everything"
      description="Draft changes below preview live. Apply commits them to the timeline."
      footer={
        <div className="flex w-full flex-col gap-2">
          <input
            value={styleName}
            onChange={(event) => setStyleName(event.target.value)}
            placeholder="New style name"
            aria-label="New style name"
            className="h-8 w-full rounded-md border border-line bg-void/50 px-2 text-[11px] text-content outline-none focus:border-accent/50"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={() => setDraft(resetDraft(project))}>
              Reset to style
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={saveStyle}>
                Save as new style
              </Button>
              <Button variant="primary" size="sm" onClick={apply}>
                Apply
              </Button>
            </div>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-content-muted">Live preview</span>
            <span className="font-mono text-[9px] text-content-faint">at {formatTime(previewTime)}</span>
          </div>
          <StylePreview project={project} timeline={previewTimeline} urls={urls} time={previewTime} />
        </div>

        <CustomizeSections draft={draft} base={base} onChange={setDraft} />
      </div>
    </Drawer>
  )
}
