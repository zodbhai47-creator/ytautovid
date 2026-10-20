import type { ReactNode } from 'react'
import type { CaptionStyle, Look } from '@/types/timeline'
import type { StyleConfig, StylePacing } from '@/lib/styleConfig'
import { Slider } from '@/components/ui'
import { ColorField, NumberField } from './inspector/InspectorParts'
import type { Draft } from './customizeDraft'

const FONTS = ['Montserrat', 'JetBrains Mono', 'Arial', 'Georgia', 'Impact', 'Trebuchet MS']

interface CustomizeSectionsProps {
  draft: Draft
  base: StyleConfig
  onChange: (updater: (draft: Draft) => Draft) => void
}

export function CustomizeSections({ draft, base, onChange }: CustomizeSectionsProps) {
  const setCaption = (patch: Partial<CaptionStyle>) =>
    onChange((current) => ({ ...current, caption: { ...current.caption, ...patch } }))
  const setLook = (patch: Partial<Look>) =>
    onChange((current) => ({ ...current, look: { ...current.look, ...patch } }))
  const setPacing = (patch: Partial<StylePacing>) =>
    onChange((current) => ({ ...current, pacing: { ...current.pacing, ...patch } }))

  return (
    <div className="space-y-5">
      <Section title="Captions">
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-1 block text-[9px] font-semibold text-content-faint">Font</span>
            <select value={draft.caption.font} onChange={(e) => setCaption({ font: e.target.value })} className="drawer-select">
              {FONTS.map((font) => <option key={font} value={font}>{font}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[9px] font-semibold text-content-faint">Weight</span>
            <select value={draft.caption.weight} onChange={(e) => setCaption({ weight: Number(e.target.value) })} className="drawer-select">
              {[400, 600, 700, 800, 900].map((weight) => <option key={weight} value={weight}>{weight}</option>)}
            </select>
          </label>
          <NumberField label="Size" value={draft.caption.size} min={16} max={180} step={1} suffix="px" onChange={(size) => setCaption({ size })} />
          <NumberField label="Position Y" value={draft.caption.posY} min={0} max={1} step={0.01} onChange={(posY) => setCaption({ posY })} />
          <ColorField label="Text color" value={draft.caption.color} onChange={(color) => setCaption({ color })} />
          <ColorField label="Active word" value={draft.caption.activeColor ?? draft.caption.color} onChange={(activeColor) => setCaption({ activeColor })} />
          <NumberField label="Stroke" value={draft.caption.stroke} min={0} max={20} step={1} suffix="px" onChange={(stroke) => setCaption({ stroke })} />
          <ColorField label="Stroke color" value={draft.caption.strokeColor} onChange={(strokeColor) => setCaption({ strokeColor })} />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <label className="block">
            <span className="mb-1 block text-[9px] font-semibold text-content-faint">Case</span>
            <select value={draft.caption.case} onChange={(e) => setCaption({ case: e.target.value as CaptionStyle['case'] })} className="drawer-select">
              <option value="normal">Normal</option><option value="upper">UPPER</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[9px] font-semibold text-content-faint">Lines</span>
            <select value={draft.caption.maxLines} onChange={(e) => setCaption({ maxLines: Number(e.target.value) as 1 | 2 })} className="drawer-select">
              <option value={1}>1</option><option value={2}>2</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[9px] font-semibold text-content-faint">Animation</span>
            <select value={draft.caption.animation} onChange={(e) => setCaption({ animation: e.target.value as CaptionStyle['animation'] })} className="drawer-select">
              <option value="none">Hard cut</option><option value="fade">Fade</option>
            </select>
          </label>
          <NumberField label="Max chars" value={draft.caption.maxChars} min={8} max={90} step={1} onChange={(maxChars) => setCaption({ maxChars })} />
          <NumberField label="Max words" value={draft.caption.maxWords} min={1} max={16} step={1} onChange={(maxWords) => setCaption({ maxWords })} />
          <NumberField label="Shadow" value={draft.caption.shadow ?? 0} min={0} max={30} step={1} suffix="px" onChange={(shadow) => setCaption({ shadow })} />
        </div>
        <label className="mt-2 flex items-center gap-2 text-[10px] text-content-muted">
          <input type="checkbox" checked={Boolean(draft.caption.bg)} onChange={(e) => setCaption({ bg: e.target.checked ? { color: '#000000', opacity: 0.55, radius: 8, padding: 14 } : undefined })} className="h-3.5 w-3.5 accent-[#a855f7]" />
          Caption background box
        </label>
        {draft.caption.bg ? (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <ColorField label="Background" value={draft.caption.bg.color} onChange={(color) => setCaption({ bg: { ...draft.caption.bg!, color } })} />
            <Slider label="Opacity" value={draft.caption.bg.opacity} min={0} max={1} step={0.01} onChange={(opacity) => setCaption({ bg: { ...draft.caption.bg!, opacity } })} />
            <NumberField label="Radius" value={draft.caption.bg.radius} min={0} max={40} step={1} suffix="px" onChange={(radius) => setCaption({ bg: { ...draft.caption.bg!, radius } })} />
            <NumberField label="Padding" value={draft.caption.bg.padding} min={0} max={40} step={1} suffix="px" onChange={(padding) => setCaption({ bg: { ...draft.caption.bg!, padding } })} />
          </div>
        ) : null}
      </Section>

      <Section title="Look">
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-1 block text-[9px] font-semibold text-content-faint">Grade</span>
            <select value={draft.look.grade} onChange={(e) => setLook({ grade: e.target.value as Look['grade'] })} className="drawer-select">
              {['none', 'warm', 'cool', 'teal-orange', 'bw', 'vintage', 'punchy', 'matte'].map((grade) => <option key={grade} value={grade}>{grade.replace(/-/g, ' ')}</option>)}
            </select>
          </label>
          <label className="flex items-end gap-2 pb-2 text-[10px] text-content-muted">
            <input type="checkbox" checked={draft.look.letterbox} onChange={(e) => setLook({ letterbox: e.target.checked })} className="h-3.5 w-3.5 accent-[#a855f7]" />
            Cinematic letterbox
          </label>
        </div>
        <div className="mt-2 space-y-2">
          <Slider label="Vignette" value={draft.look.vignette} min={0} max={0.8} step={0.01} onChange={(vignette) => setLook({ vignette })} />
          <Slider label="Grain" value={draft.look.grain} min={0} max={0.5} step={0.01} onChange={(grain) => setLook({ grain })} />
        </div>
      </Section>

      <Section title="Pacing">
        <div className="grid grid-cols-3 gap-2">
          <NumberField label="Avg beat" value={draft.pacing.avgBeat} min={1} max={12} step={0.1} suffix="s" onChange={(avgBeat) => setPacing({ avgBeat })} />
          <NumberField label="Max B-roll" value={draft.pacing.maxBroll} min={1} max={16} step={0.1} suffix="s" onChange={(maxBroll) => setPacing({ maxBroll })} />
          <NumberField label="Silence cut" value={draft.pacing.silenceCut} min={0.1} max={2} step={0.01} suffix="s" onChange={(silenceCut) => setPacing({ silenceCut })} />
        </div>
        <div className="mt-2">
          <Slider label="B-roll density" value={draft.pacing.brollDensity} min={0} max={1} step={0.01} onChange={(brollDensity) => setPacing({ brollDensity })} />
        </div>
        <label className="flex items-center gap-2 text-[10px] text-content-muted">
          <input type="checkbox" checked={draft.pacing.removeFillers} onChange={(e) => setPacing({ removeFillers: e.target.checked })} className="h-3.5 w-3.5 accent-[#a855f7]" />
          Remove filler words
        </label>
      </Section>

      <Section title="Graphics">
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-1 block text-[9px] font-semibold text-content-faint">Density</span>
            <select value={draft.graphicsDensity} onChange={(e) => onChange((d) => ({ ...d, graphicsDensity: e.target.value as Draft['graphicsDensity'] }))} className="drawer-select">
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
            </select>
          </label>
          <ColorField label="Accent" value={draft.accent} onChange={(accent) => onChange((d) => ({ ...d, accent }))} />
        </div>
        <label className="mt-2 flex items-center gap-2 text-[10px] text-content-muted">
          <input type="checkbox" checked={draft.maps} onChange={(e) => onChange((d) => ({ ...d, maps: e.target.checked }))} className="h-3.5 w-3.5 accent-[#a855f7]" />
          Allow animated maps
        </label>
        <p className="mt-1.5 text-[9px] leading-relaxed text-content-faint">
          {base.enabledGraphics.length} templates in this style’s allowlist. Density and accent affect future generations;
          existing overlays remain editable.
        </p>
      </Section>

      <Section title="Audio">
        <div className="grid grid-cols-2 gap-2">
          <NumberField label="Music gain" value={draft.audio.musicGainDb} min={-48} max={6} step={1} suffix="dB" onChange={(musicGainDb) => onChange((d) => ({ ...d, audio: { ...d.audio, musicGainDb } }))} />
          <NumberField label="Duck under speech" value={draft.audio.duckAmountDb} min={0} max={30} step={1} suffix="dB" onChange={(duckAmountDb) => onChange((d) => ({ ...d, audio: { ...d.audio, duckAmountDb } }))} />
          <label className="block">
            <span className="mb-1 block text-[9px] font-semibold text-content-faint">Loudness target</span>
            <select value={draft.audio.normalizeLufs} onChange={(e) => onChange((d) => ({ ...d, audio: { ...d.audio, normalizeLufs: Number(e.target.value) as -14 | -16 } }))} className="drawer-select">
              <option value={-14}>-14 LUFS (web)</option><option value={-16}>-16 LUFS (podcast)</option>
            </select>
          </label>
        </div>
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line/60 pt-4">
      <h3 className="mb-2 text-[9px] font-extrabold uppercase tracking-[0.16em] text-accent-soft">{title}</h3>
      {children}
    </section>
  )
}
