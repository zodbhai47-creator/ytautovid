import { useState } from 'react'
import { Plus, Shapes, Type } from 'lucide-react'
import type { GraphicTemplate, Project, Timeline } from '@/types/timeline'
import { GRAPHIC_SAMPLES } from '@/lib/hm/sampleGraphicsData'
import { addGraphic } from '@/lib/editor/graphicActions'
import { useEditorStore } from '@/stores/editorStore'
import { Input, useToast } from '@/components/ui'
import { formatTime } from '@/lib/utils'
import { PanelEmpty, PanelTitle } from './PanelParts'

const TEXT_TEMPLATES = new Set<GraphicTemplate>([
  'kineticTitle',
  'lowerThird',
  'chapterTitle',
  'quoteCard',
  'bulletList',
  'callout',
  'dateStamp',
  'sourceTag',
])

interface GraphicsPanelProps {
  project: Project
  timeline: Timeline
  mode: 'all' | 'text'
}

export function GraphicsPanel({ project, timeline, mode }: GraphicsPanelProps) {
  const toast = useToast()
  const [text, setText] = useState('')
  const samples = mode === 'text' ? GRAPHIC_SAMPLES.filter((sample) => TEXT_TEMPLATES.has(sample.template)) : GRAPHIC_SAMPLES

  const add = (template: GraphicTemplate) => {
    const at = useEditorStore.getState().playhead
    const result = addGraphic(project, template, at, 4, mode === 'text' ? text : undefined)
    useEditorStore.getState().applyProject(result.project)
    useEditorStore.getState().select([result.clipId])
    toast({
      title: `${mode === 'text' ? 'Text' : 'Graphic'} added`,
      description: `At ${formatTime(at)}. Drag the box on the player or fine-tune it in the Inspector.`,
      variant: 'success',
    })
  }

  return (
    <div>
      <PanelTitle
        title={mode === 'text' ? 'Text & titles' : 'Graphics'}
        detail="Overlays are added at the playhead and stay fully editable."
      />
      {mode === 'text' ? (
        <Input
          label="Text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="The city that changed everything"
          hint="Used when the chosen template has a primary text field."
          containerClassName="mb-3"
        />
      ) : null}
      {samples.length === 0 ? (
        <PanelEmpty icon={<Shapes className="h-4 w-4" />} title="No templates" detail="This style has no matching overlays." />
      ) : (
        <div className="grid grid-cols-2 gap-1.5">
          {samples.map((sample) => (
            <button
              key={sample.template}
              type="button"
              onClick={() => add(sample.template)}
              className="group min-h-[64px] rounded-lg border border-line/80 bg-panel-alt/60 p-2 text-left transition hover:border-accent/50 hover:bg-panel-raised"
            >
              <span className="flex items-center justify-between gap-1 text-[10px] font-bold text-content">
                {sample.label}
                <Plus className="h-3 w-3 text-content-faint group-hover:text-accent-soft" aria-hidden />
              </span>
              <span className="mt-1 line-clamp-2 block text-[9px] leading-snug text-content-faint">{sample.detail}</span>
            </button>
          ))}
        </div>
      )}
      <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-content-faint">
        {mode === 'text' ? <Type className="mt-0.5 h-3 w-3 shrink-0" aria-hidden /> : null}
        <span>
          {timeline.aspect} · {timeline.fps} fps · {formatTime(timeline.duration)} timeline. Edit content, colors and
          animation in the Inspector.
        </span>
      </p>
    </div>
  )
}
