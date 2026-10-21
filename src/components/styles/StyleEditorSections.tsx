import type { EditStyle } from '@/types/style'
import { NumberField, TextAreaField } from '@/components/editor/inspector/InspectorParts'
import { Slider } from '@/components/ui'
import { TRANSITIONS } from '@/lib/styles/styleSchema'
import { Check, FieldLabel, patchStyle, checkChipClass, type StyleSectionProps } from './styleEditorControls'

export function PacingSection({ draft, setDraft }: StyleSectionProps) {
  return (
    <div className="space-y-4">
      <p className="text-[11px] leading-relaxed text-content-faint">
        Pacing drives the AI director prompt and the generated cut rhythm. The sample preview updates
        immediately.
      </p>
      <div className="grid grid-cols-3 gap-2">
        <NumberField
          label="Average beat"
          value={draft.pacing.avgBeat}
          min={0.8}
          max={20}
          step={0.1}
          suffix="s"
          onChange={(avgBeat) => setDraft((current) => ({ ...current, pacing: { ...current.pacing, avgBeat } }))}
        />
        <NumberField
          label="Max B-roll"
          value={draft.pacing.maxBroll}
          min={0.8}
          max={20}
          step={0.1}
          suffix="s"
          onChange={(maxBroll) => setDraft((current) => ({ ...current, pacing: { ...current.pacing, maxBroll } }))}
        />
        <NumberField
          label="Silence cut"
          value={draft.pacing.silenceCut}
          min={0.05}
          max={5}
          step={0.01}
          suffix="s"
          onChange={(silenceCut) => setDraft((current) => ({ ...current, pacing: { ...current.pacing, silenceCut } }))}
        />
      </div>
      <Slider
        label="B-roll density"
        value={draft.brollDensity}
        min={0}
        max={1}
        step={0.01}
        suffix="share"
        onChange={(brollDensity) => patchStyle(setDraft, { brollDensity })}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <Check
          label="Remove filler words"
          checked={draft.pacing.removeFillers}
          onChange={(removeFillers) =>
            setDraft((current) => ({ ...current, pacing: { ...current.pacing, removeFillers } }))
          }
        />
        <Check
          label="Allow maps"
          checked={draft.maps}
          onChange={(maps) => patchStyle(setDraft, { maps })}
          description="Location mentions may become animated map scenes."
        />
      </div>
      <TextAreaField
        label="Director notes"
        value={draft.directorNotes}
        rows={3}
        onChange={(directorNotes) => patchStyle(setDraft, { directorNotes })}
      />
    </div>
  )
}

export function MotionSection({ draft, setDraft }: StyleSectionProps) {
  const toggleTransition = (kind: EditStyle['transitions'][number], checked: boolean) => {
    const next = checked
      ? [...draft.transitions, kind]
      : draft.transitions.filter((entry) => entry !== kind)
    if (next.length === 0) return
    patchStyle(setDraft, { transitions: next })
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        <Check
          label="Punch-ins"
          checked={draft.motion.punchIns}
          onChange={(punchIns) => setDraft((current) => ({ ...current, motion: { ...current.motion, punchIns } }))}
          description="Scale jumps on selected cuts."
        />
        <Check
          label="Zoom drift"
          checked={draft.motion.zoomDrift}
          onChange={(zoomDrift) => setDraft((current) => ({ ...current, motion: { ...current.motion, zoomDrift } }))}
          description="Slow push or pull across a clip."
        />
        <Check
          label="Shake"
          checked={draft.motion.shake}
          onChange={(shake) => setDraft((current) => ({ ...current, motion: { ...current.motion, shake } }))}
          description="Deterministic impact shake, used sparingly."
        />
        <Check
          label="Whip energy"
          checked={draft.motion.whip}
          onChange={(whip) => setDraft((current) => ({ ...current, motion: { ...current.motion, whip } }))}
          description="Allows whip transitions in generated cuts."
        />
      </div>
      <div className="grid grid-cols-[1fr_120px] items-end gap-3">
        <p className="text-[10px] leading-relaxed text-content-faint">
          Punch-ins are placed every N generated clips. The first clip always opens on a hard cut.
        </p>
        <NumberField
          label="Punch-in every"
          value={draft.motion.punchInEvery}
          min={1}
          max={30}
          step={1}
          suffix="clips"
          onChange={(punchInEvery) =>
            setDraft((current) => ({ ...current, motion: { ...current.motion, punchInEvery } }))
          }
        />
      </div>

      <div>
        <FieldLabel>Transitions</FieldLabel>
        <div className="grid grid-cols-2 gap-1.5">
          {TRANSITIONS.map((kind) => {
            const checked = draft.transitions.includes(kind)
            return (
              <label
                key={kind}
                className={checkChipClass(checked)}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => toggleTransition(kind, event.target.checked)}
                  className="h-3 w-3 accent-[#a855f7]"
                />
                {kind.replace(/-/g, ' ')}
              </label>
            )
          })}
        </div>
      </div>
    </div>
  )
}
