import { useCallback, useEffect, useRef, useState } from 'react'
import type { Timeline } from '@/types/timeline'
import type { FrameSource } from '@/lib/hm/source'
import type { PlayerSeekRequest } from '@/components/Player'
import { Player } from '@/components/Player'
import { useEditorStore } from '@/stores/editorStore'
import { CanvasOverlay } from './CanvasOverlay'

interface EditorPlayerProps {
  timeline: Timeline
  sources: FrameSource
  audioUrl?: string
  seekRequest: PlayerSeekRequest | null
  selected: string[]
  safeGuides: boolean
}

export function EditorPlayer({ timeline, sources, audioUrl, seekRequest, selected, safeGuides }: EditorPlayerProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)
  const setPlayhead = useEditorStore((state) => state.setPlayhead)
  const onTime = useCallback((time: number) => setPlayhead(time), [setPlayhead])

  useEffect(() => {
    const node = stageRef.current
    if (!node) return
    const update = () => {
      const availableWidth = Math.max(160, node.clientWidth - 32)
      const availableHeight = Math.max(90, node.clientHeight - 32)
      const ratio = timeline.width / timeline.height
      let width = availableWidth
      let height = width / ratio
      if (height > availableHeight) {
        height = availableHeight
        width = height * ratio
      }
      setSize({ width, height })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [timeline.width, timeline.height])

  return (
    <div
      ref={stageRef}
      className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_40%,rgba(168,85,247,0.055),transparent_60%)] p-4"
    >
      {size ? (
        <div style={{ width: size.width, height: size.height }} className="relative shrink-0">
          <Player
            timeline={timeline}
            sources={sources}
            audioUrl={audioUrl}
            seekRequest={seekRequest ?? undefined}
            onTime={onTime}
            externalKeyboard
            className="h-full w-full"
            overlay={<CanvasOverlay timeline={timeline} selected={selected} safeGuides={safeGuides} />}
          />
        </div>
      ) : null}
    </div>
  )
}
