import type { EditStyle } from '@/types/style'
import type { GraphicTemplate } from '@/types/timeline'
import { ColorField, NumberField } from '@/components/editor/inspector/InspectorParts'
import { GRAPHIC_TEMPLATES, GRAPHICS_DENSITIES } from '@/lib/styles/styleSchema'
import {
  checkChipClass,
  Check,
  FieldLabel,
  patchStyle,
  selectClass,
  type StyleSectionProps,
} from './styleEditorControls'

export function GraphicsSection({ draft, setDraft }: StyleSectionProps) {
  const toggleTemplate = (template: GraphicTemplate, checked: boolean) => {
    const next = checked
      ? [...draft.enabledGraphics, template]
      : draft.enabledGraphics.filter((entry) => entry !== template)
    if (next.length === 0) return
    patchStyle(setDraft, { enabledGraphics: next })
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <FieldLabel>Density</FieldLabel>
          <select
            value={draft.graphicsDensity}
            onChange={(event) =>
              patchStyle(setDraft, { graphicsDensity: event.target.value as EditStyle['graphicsDensity'] })
            }
            className={selectClass}
          >
            {GRAPHICS_DENSITIES.map((density) => (
              <option key={density} value={density}>
                {density}
              </option>
            ))}
          </select>
        </label>
        <ColorField
          label="Accent colour"
          value={draft.accent}
          onChange={(accent) => patchStyle(setDraft, { accent })}
        />
      </div>
      <Check
        label="Allow animated maps"
        checked={draft.maps}
        onChange={(maps) => patchStyle(setDraft, { maps })}
        description="Uses the bundled world atlas; no tiles or API keys."
      />
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <FieldLabel>Allowed graphics</FieldLabel>
          <span className="font-mono text-[9px] text-content-faint">
            {draft.enabledGraphics.length} / {GRAPHIC_TEMPLATES.length}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {GRAPHIC_TEMPLATES.map((template) => {
            const checked = draft.enabledGraphics.includes(template)
            return (
              <label key={template} className={checkChipClass(checked)}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => toggleTemplate(template, event.target.checked)}
                  className="h-3 w-3 shrink-0 accent-[#a855f7]"
                />
                <span className="truncate">{template}</span>
              </label>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function SoundSection({ draft, setDraft }: StyleSectionProps) {
  const music = draft.music
  return (
    <div className="space-y-4">
      <Check
        label="Music bed"
        checked={Boolean(music)}
        onChange={(enabled) =>
          patchStyle(setDraft, {
            music: enabled ? { mood: 'cinematic ambient', gainDb: -20, duckDb: 12 } : null,
          })
        }
        description="A future generation can search or attach a matching track."
      />
      {music ? (
        <div className="space-y-3 rounded-lg border border-line/60 bg-void/20 p-3">
          <label className="block">
            <FieldLabel>Mood description</FieldLabel>
            <input
              value={music.mood}
              maxLength={120}
              onChange={(event) =>
                setDraft((current) =>
                  current.music
                    ? { ...current, music: { ...current.music, mood: event.target.value } }
                    : current,
                )
              }
              className={selectClass}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <NumberField
              label="Music gain"
              value={music.gainDb}
              min={-60}
              max={12}
              step={1}
              suffix="dB"
              onChange={(gainDb) =>
                setDraft((current) =>
                  current.music ? { ...current, music: { ...current.music, gainDb } } : current,
                )
              }
            />
            <NumberField
              label="Duck under speech"
              value={music.duckDb}
              min={0}
              max={40}
              step={1}
              suffix="dB"
              onChange={(duckDb) =>
                setDraft((current) =>
                  current.music ? { ...current, music: { ...current.music, duckDb } } : current,
                )
              }
            />
          </div>
        </div>
      ) : null}

      <Check
        label="Sound effects"
        checked={draft.sfx.enabled}
        onChange={(enabled) =>
          setDraft((current) => ({ ...current, sfx: { ...current.sfx, enabled } }))
        }
        description="Only at real transitions and graphic entries, max one per eight seconds."
      />
      {draft.sfx.enabled ? (
        <label className="block">
          <FieldLabel>SFX pack</FieldLabel>
          <select
            value={draft.sfx.pack}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                sfx: { ...current.sfx, pack: event.target.value as EditStyle['sfx']['pack'] },
              }))
            }
            className={selectClass}
          >
            <option value="subtle">Subtle</option>
            <option value="cinematic">Cinematic</option>
          </select>
        </label>
      ) : null}
    </div>
  )
}
