import type { CaptionStyle } from '@/types/timeline'
import type { StyleSectionProps } from './styleEditorControls'
import { ColorField, NumberField } from '@/components/editor/inspector/InspectorParts'
import { Slider } from '@/components/ui'

const FONTS = ['Montserrat', 'JetBrains Mono', 'Arial', 'Georgia', 'Impact', 'Trebuchet MS']

export function CaptionSection({ draft, setDraft }: StyleSectionProps) {
  const caption = draft.captions
  const setCaption = (patch: Partial<CaptionStyle>) =>
    setDraft((current) => ({ ...current, captions: { ...current.captions, ...patch } }))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="mb-1 block text-[9px] font-semibold text-content-faint">Font</span>
          <select
            value={caption.font}
            onChange={(event) => setCaption({ font: event.target.value })}
            className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50"
          >
            {FONTS.map((font) => (
              <option key={font} value={font}>{font}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[9px] font-semibold text-content-faint">Weight</span>
          <select
            value={caption.weight}
            onChange={(event) => setCaption({ weight: Number(event.target.value) })}
            className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50"
          >
            {[400, 500, 600, 700, 800, 900].map((weight) => (
              <option key={weight} value={weight}>{weight}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <NumberField label="Size" value={caption.size} min={10} max={220} step={1} suffix="px" onChange={(size) => setCaption({ size })} />
        <NumberField label="Max chars" value={caption.maxChars} min={4} max={100} step={1} onChange={(maxChars) => setCaption({ maxChars })} />
        <NumberField label="Max words" value={caption.maxWords} min={1} max={20} step={1} onChange={(maxWords) => setCaption({ maxWords })} />
        <NumberField label="Stroke" value={caption.stroke} min={0} max={30} step={1} suffix="px" onChange={(stroke) => setCaption({ stroke })} />
        <NumberField label="Shadow" value={caption.shadow ?? 0} min={0} max={40} step={1} suffix="px" onChange={(shadow) => setCaption({ shadow })} />
        <label className="block">
          <span className="mb-1 block text-[9px] font-semibold text-content-faint">Lines</span>
          <select
            value={caption.maxLines}
            onChange={(event) => setCaption({ maxLines: Number(event.target.value) as 1 | 2 })}
            className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50"
          >
            <option value={1}>1 line</option>
            <option value={2}>2 lines</option>
          </select>
        </label>
      </div>

      <Slider
        label="Vertical position"
        value={caption.posY}
        min={0.1}
        max={0.95}
        step={0.01}
        suffix="0–1"
        onChange={(posY) => setCaption({ posY })}
      />

      <div className="grid grid-cols-2 gap-2">
        <ColorField label="Text" value={caption.color} onChange={(color) => setCaption({ color })} />
        <ColorField
          label="Active word"
          value={caption.activeColor ?? caption.color}
          onChange={(activeColor) => setCaption({ activeColor })}
        />
        <ColorField label="Stroke" value={caption.strokeColor} onChange={(strokeColor) => setCaption({ strokeColor })} />
        <label className="block">
          <span className="mb-1 block text-[9px] font-semibold text-content-faint">Case</span>
          <select
            value={caption.case}
            onChange={(event) => setCaption({ case: event.target.value as CaptionStyle['case'] })}
            className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50"
          >
            <option value="normal">Normal</option>
            <option value="upper">UPPERCASE</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="mb-1 block text-[9px] font-semibold text-content-faint">Animation</span>
          <select
            value={caption.animation}
            onChange={(event) => setCaption({ animation: event.target.value as CaptionStyle['animation'] })}
            className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50"
          >
            <option value="none">Hard cut</option>
            <option value="fade">Fade</option>
          </select>
        </label>
        <label className="flex items-end gap-2 pb-2 text-[10px] text-content-muted">
          <input
            type="checkbox"
            checked={Boolean(caption.bg)}
            onChange={(event) =>
              setCaption({
                bg: event.target.checked
                  ? { color: '#09090f', opacity: 0.58, radius: 10, padding: 14 }
                  : undefined,
              })
            }
            className="h-3.5 w-3.5 accent-[#a855f7]"
          />
          Background box
        </label>
      </div>

      {caption.bg ? (
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-line/60 bg-void/20 p-3">
          <ColorField label="Box colour" value={caption.bg.color} onChange={(color) => setCaption({ bg: { ...caption.bg!, color } })} />
          <NumberField label="Opacity" value={caption.bg.opacity} min={0} max={1} step={0.01} onChange={(opacity) => setCaption({ bg: { ...caption.bg!, opacity } })} />
          <NumberField label="Radius" value={caption.bg.radius} min={0} max={80} step={1} suffix="px" onChange={(radius) => setCaption({ bg: { ...caption.bg!, radius } })} />
          <NumberField label="Padding" value={caption.bg.padding} min={0} max={80} step={1} suffix="px" onChange={(padding) => setCaption({ bg: { ...caption.bg!, padding } })} />
        </div>
      ) : null}
    </div>
  )
}
