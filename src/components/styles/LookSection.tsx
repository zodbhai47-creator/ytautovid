import type { Look } from '@/types/timeline'
import type { StyleSectionProps } from './styleEditorControls'
import { Slider } from '@/components/ui'
import { GRADES } from '@/lib/styles/styleSchema'
import { cn } from '@/lib/utils'

const GRADE_LABELS: Record<Look['grade'], string> = {
  none: 'None · untouched',
  warm: 'Warm · golden lift',
  cool: 'Cool · blue shadows',
  'teal-orange': 'Teal-orange · blockbuster',
  bw: 'Black & white · contrast',
  vintage: 'Vintage · faded print',
  punchy: 'Punchy · saturated',
  matte: 'Matte · lifted blacks',
}

export function LookSection({ draft, setDraft }: StyleSectionProps) {
  const setLook = (patch: Partial<Look>) =>
    setDraft((current) => ({ ...current, look: { ...current.look, ...patch } }))

  return (
    <div className="space-y-4">
      <div>
        <span className="mb-1.5 block text-[9px] font-semibold text-content-faint">Grade</span>
        <div className="grid grid-cols-2 gap-1.5">
          {GRADES.map((grade) => (
            <button
              key={grade}
              type="button"
              onClick={() => setLook({ grade })}
              className={cn(
                'rounded-md border px-2 py-1.5 text-left text-[10px] transition',
                draft.look.grade === grade
                  ? 'border-accent/50 bg-accent/10 text-content'
                  : 'border-line/60 bg-void/30 text-content-muted hover:border-line-bright',
              )}
            >
              {GRADE_LABELS[grade]}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Slider label="Vignette" value={draft.look.vignette} min={0} max={1} step={0.01} onChange={(vignette) => setLook({ vignette })} />
        <Slider label="Film grain" value={draft.look.grain} min={0} max={1} step={0.01} onChange={(grain) => setLook({ grain })} />
      </div>

      <label className="flex cursor-pointer items-start gap-2 rounded-md border border-line/60 bg-void/30 px-2.5 py-2 text-[10px] text-content-muted transition hover:border-line-bright">
        <input
          type="checkbox"
          checked={draft.look.letterbox}
          onChange={(event) => setLook({ letterbox: event.target.checked })}
          className="mt-0.5 h-3.5 w-3.5 accent-[#a855f7]"
        />
        <span>
          <span className="block font-semibold text-content">Cinematic letterbox</span>
          <span className="mt-0.5 block leading-relaxed text-content-faint">
            Adds 7% bars at the top and bottom during preview and export.
          </span>
        </span>
      </label>
    </div>
  )
}
