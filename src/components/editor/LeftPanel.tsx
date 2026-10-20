import {
  Captions,
  Globe2,
  Image as ImageIcon,
  Map as MapIcon,
  Music,
  Shapes,
  Sparkles,
  Type,
} from 'lucide-react'
import type { Project, Timeline } from '@/types/timeline'
import type { TimelineMedia } from '@/hooks/useTimelineMedia'
import { cn } from '@/lib/utils'
import { MediaPanel } from './panels/MediaPanel'
import { StockPanel, type StockRequest } from './panels/StockPanel'
import { GraphicsPanel } from './panels/GraphicsPanel'
import { MapsPanel } from './panels/MapsPanel'
import { AudioPanel } from './panels/AudioPanel'
import { CaptionsPanel } from './panels/CaptionsPanel'

export type EditorTab = 'media' | 'stock' | 'graphics' | 'maps' | 'text' | 'music' | 'sfx' | 'captions'

const TABS: { id: EditorTab; label: string; icon: typeof ImageIcon }[] = [
  { id: 'media', label: 'Media', icon: ImageIcon },
  { id: 'stock', label: 'Stock', icon: Globe2 },
  { id: 'graphics', label: 'Graphics', icon: Shapes },
  { id: 'maps', label: 'Maps', icon: MapIcon },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'music', label: 'Music', icon: Music },
  { id: 'sfx', label: 'SFX', icon: Sparkles },
  { id: 'captions', label: 'Captions', icon: Captions },
]

interface LeftPanelProps {
  project: Project
  timeline: Timeline
  media: TimelineMedia
  tab: EditorTab
  onTab: (tab: EditorTab) => void
  stockRequest: StockRequest | null
  onStockConsumed: () => void
  onOpenCustomize: () => void
}

export function LeftPanel({
  project,
  timeline,
  media,
  tab,
  onTab,
  stockRequest,
  onStockConsumed,
  onOpenCustomize,
}: LeftPanelProps) {
  return (
    <aside className="flex w-[292px] shrink-0 flex-col border-r border-line/70 bg-panel/75">
      <div className="grid grid-cols-4 gap-1 border-b border-line/60 p-2" role="tablist" aria-label="Editor panels">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            title={label}
            onClick={() => onTab(id)}
            className={cn(
              'flex h-11 flex-col items-center justify-center gap-0.5 rounded-lg border text-[9px] font-bold transition',
              tab === id
                ? 'border-accent/45 bg-accent/15 text-accent-soft'
                : 'border-transparent text-content-faint hover:bg-white/5 hover:text-content',
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {tab === 'media' ? <MediaPanel project={project} timeline={timeline} media={media} /> : null}
        {tab === 'stock' ? (
          <StockPanel project={project} timeline={timeline} request={stockRequest} onConsumed={onStockConsumed} />
        ) : null}
        {tab === 'graphics' ? <GraphicsPanel project={project} timeline={timeline} mode="all" /> : null}
        {tab === 'maps' ? <MapsPanel project={project} timeline={timeline} /> : null}
        {tab === 'text' ? <GraphicsPanel project={project} timeline={timeline} mode="text" /> : null}
        {tab === 'music' ? <AudioPanel project={project} timeline={timeline} media={media} mode="music" /> : null}
        {tab === 'sfx' ? <AudioPanel project={project} timeline={timeline} media={media} mode="sfx" /> : null}
        {tab === 'captions' ? (
          <CaptionsPanel project={project} timeline={timeline} onOpenCustomize={onOpenCustomize} />
        ) : null}
      </div>
    </aside>
  )
}
