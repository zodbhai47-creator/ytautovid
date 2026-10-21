import { useState, type ReactNode } from 'react'
import { Download, RotateCcw, Save } from 'lucide-react'
import type { EditStyle } from '@/types/style'
import { ASPECTS } from '@/lib/styles/styleSchema'
import { Button, Input } from '@/components/ui'
import { CaptionSection } from './CaptionSection'
import { LookSection } from './LookSection'
import { MotionSection, PacingSection } from './StyleEditorSections'
import { GraphicsSection, SoundSection } from './StyleGraphicsSoundSections'

const TABS = ['Pacing', 'Motion', 'Captions', 'Look', 'Graphics', 'Sound'] as const
type Tab = (typeof TABS)[number]

interface StyleStudioEditorProps {
  draft: EditStyle
  dirty: boolean
  isBuiltIn: boolean
  onChange: (updater: (draft: EditStyle) => EditStyle) => void
  onSave: () => void
  onReset: () => void
  onExport: () => void
}

export function StyleStudioEditor({
  draft,
  dirty,
  isBuiltIn,
  onChange,
  onSave,
  onReset,
  onExport,
}: StyleStudioEditorProps) {
  const [tab, setTab] = useState<Tab>('Pacing')
  const sectionProps = { draft, setDraft: onChange }

  return (
    <div className="flex min-h-0 flex-col rounded-xl border border-line/80 bg-panel">
      <div className="border-b border-line/70 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <p className="eyebrow">Style editor</p>
            <h2 className="mt-1 text-sm font-extrabold text-white">{isBuiltIn ? 'Customize preset' : 'Edit style'}</h2>
          </div>
          <span className="rounded-full border border-line bg-void/50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-content-faint">
            {isBuiltIn ? 'Built-in' : 'Custom'}
          </span>
        </div>
        <Input
          label="Style name"
          value={draft.name}
          maxLength={80}
          onChange={(event) => onChange((current) => ({ ...current, name: event.target.value }))}
        />
        <label className="mt-3 block">
          <span className="mb-1 block text-[9px] font-semibold text-content-faint">Aspect ratio</span>
          <select
            value={draft.aspect}
            onChange={(event) =>
              onChange((current) => ({ ...current, aspect: event.target.value as EditStyle['aspect'] }))
            }
            className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50"
          >
            {ASPECTS.map((aspect) => (
              <option key={aspect} value={aspect}>{aspect}</option>
            ))}
          </select>
        </label>
        {isBuiltIn ? (
          <p className="mt-2 rounded-md border border-accent/20 bg-accent/5 px-2 py-1.5 text-[9px] leading-relaxed text-accent-soft">
            Built-in presets stay intact. Saving creates a custom copy you can keep editing.
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-3 gap-1 border-b border-line/70 px-2 py-2">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={
              tab === item
                ? 'rounded-md border border-accent/40 bg-accent/12 px-2.5 py-1.5 text-[10px] font-semibold text-accent-soft'
                : 'rounded-md border border-transparent px-2.5 py-1.5 text-[10px] font-semibold text-content-faint transition hover:bg-white/5 hover:text-content'
            }
          >
            {item}
          </button>
        ))}
      </div>

      <div className="min-h-[380px] flex-1 overflow-y-auto p-4">
        {tab === 'Pacing' ? <Section title="Cut rhythm"><PacingSection {...sectionProps} /></Section> : null}
        {tab === 'Motion' ? <Section title="Camera & transitions"><MotionSection {...sectionProps} /></Section> : null}
        {tab === 'Captions' ? <Section title="Caption treatment"><CaptionSection {...sectionProps} /></Section> : null}
        {tab === 'Look' ? <Section title="Grade & texture"><LookSection {...sectionProps} /></Section> : null}
        {tab === 'Graphics' ? <Section title="Overlays & maps"><GraphicsSection {...sectionProps} /></Section> : null}
        {tab === 'Sound' ? <Section title="Music & SFX"><SoundSection {...sectionProps} /></Section> : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 p-3">
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={onReset} disabled={!dirty}>
            <RotateCcw aria-hidden className="h-3.5 w-3.5" />
            Reset
          </Button>
          <Button variant="ghost" size="sm" onClick={onExport}>
            <Download aria-hidden className="h-3.5 w-3.5" />
            Export
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9px] text-content-faint">{dirty ? 'Unsaved changes' : 'Saved'}</span>
          <Button size="sm" onClick={onSave} disabled={!dirty || !draft.name.trim()}>
            <Save aria-hidden className="h-3.5 w-3.5" />
            {isBuiltIn ? 'Save as custom' : 'Save changes'}
          </Button>
        </div>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 text-[9px] font-extrabold uppercase tracking-[0.16em] text-content-muted">{title}</h3>
      {children}
    </section>
  )
}
