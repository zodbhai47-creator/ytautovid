import { useEffect, useMemo, useRef, useState } from 'react'
import type { VideoItem } from '@/types/timeline'
import type { StockRequest } from './panels/StockPanel'
import { PreviewSource } from '@/lib/hm/previewSource'
import { beatForClip } from '@/lib/editor/stockActions'
import { useTimelineMedia } from '@/hooks/useTimelineMedia'
import { useEditorAutosave } from '@/hooks/useEditorAutosave'
import { useEditorShortcuts } from '@/hooks/useEditorShortcuts'
import { useEditorStore } from '@/stores/editorStore'
import { ExportDialog } from '@/components/export/ExportDialog'
import { EditorHeader } from './EditorHeader'
import { LeftPanel, type EditorTab } from './LeftPanel'
import { EditorPlayer } from './EditorPlayer'
import { Inspector } from './Inspector'
import { AdvancedTimeline } from './timeline/AdvancedTimeline'
import { CustomizeDrawer } from './CustomizeDrawer'

function assetKey(project: { assets: { id: string; kind: string; url?: string; blobKey?: string }[] }): string {
  return project.assets.map((asset) => `${asset.id}:${asset.kind}:${asset.url ?? ''}:${asset.blobKey ?? ''}`).join('|')
}

export function EditorWorkspace() {
  const project = useEditorStore((state) => state.project)
  const timeline = project?.timeline
  const selected = useEditorStore((state) => state.selected)
  const seekRequest = useEditorStore((state) => state.seekRequest)
  const setPlayhead = useEditorStore((state) => state.setPlayhead)
  const media = useTimelineMedia(project)
  const save = useEditorAutosave()
  useEditorShortcuts(save.saveNow)

  const [tab, setTab] = useState<EditorTab>('media')
  const [stockRequest, setStockRequest] = useState<StockRequest | null>(null)
  const [safeGuides, setSafeGuides] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const stockSeq = useRef(0)

  const sourceKey = useMemo(() => (project ? assetKey(project) : ''), [project])
  // Keep the media array stable across credit-only edits so videos are not rebuilt.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const assets = useMemo(() => project?.assets ?? [], [sourceKey])
  const sources = useMemo(
    () => (timeline ? new PreviewSource(assets, timeline, media.urls) : null),
    // Timeline changes are synced into the live source without rebuilding video elements.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [assets, media.urls],
  )

  useEffect(() => {
    if (sources && timeline) sources.syncTimeline(timeline)
  }, [sources, timeline])

  useEffect(() => {
    return () => sources?.destroy?.()
  }, [sources])

  if (!project || !timeline) return null

  const audioUrl = timeline.trackState?.voice?.muted ? undefined : media.urls[timeline.audio.voice.assetId]

  const openReplace = (item: VideoItem) => {
    const beat = beatForClip(project, item)
    const asset = project.assets.find((entry) => entry.id === item.assetId)
    const fallback = asset?.credit?.title ?? asset?.id.slice(0, 12) ?? 'cinematic b-roll'
    stockSeq.current += 1
    setStockRequest({
      id: stockSeq.current,
      mode: 'replace',
      clipId: item.id,
      queries: beat?.queries ?? [fallback, `${fallback} close up`, `${fallback} slow motion`],
      label: beat?.visual,
    })
    setTab('stock')
  }

  const onCaptionClick = (id: string) => {
    const group = timeline.captions.groups.find((entry) => entry.id === id)
    if (group) useEditorStore.getState().requestSeek(group.start + 0.02)
    setTab('captions')
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-void">
      <EditorHeader
        project={project}
        save={save}
        safeGuides={safeGuides}
        onSafeGuides={setSafeGuides}
        onCustomize={() => setDrawerOpen(true)}
        onExport={() => setExportOpen(true)}
      />

      <div className="flex min-h-0 flex-1">
        <LeftPanel
          project={project}
          timeline={timeline}
          media={media}
          tab={tab}
          onTab={setTab}
          stockRequest={stockRequest}
          onStockConsumed={() => setStockRequest(null)}
          onOpenCustomize={() => setDrawerOpen(true)}
        />

        <main className="flex min-w-0 flex-1 flex-col">
          {sources ? (
            <EditorPlayer
              timeline={timeline}
              sources={sources}
              audioUrl={audioUrl}
              seekRequest={seekRequest}
              selected={selected}
              safeGuides={safeGuides}
            />
          ) : (
            <div className="flex min-h-0 flex-1 items-center justify-center text-xs text-content-faint">Preparing preview…</div>
          )}
          <AdvancedTimeline project={project} timeline={timeline} media={media} onCaptionClick={onCaptionClick} />
        </main>

        <Inspector project={project} timeline={timeline} onReplace={openReplace} />
      </div>

      <CustomizeDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        project={project}
        timeline={timeline}
        urls={media.urls}
      />

      <ExportDialog
        open={exportOpen}
        project={project}
        onClose={() => setExportOpen(false)}
        onProject={(next) => {
          useEditorStore.getState().replaceProject(next)
          setPlayhead(Math.min(useEditorStore.getState().playhead, next.timeline?.duration ?? 0))
        }}
      />
    </div>
  )
}
