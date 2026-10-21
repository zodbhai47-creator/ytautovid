import type { EditStyle } from '@/types/style'
import { cn } from '@/lib/utils'

export interface StyleSectionProps {
  draft: EditStyle
  setDraft: (updater: (draft: EditStyle) => EditStyle) => void
}

export function patchStyle(
  setDraft: (updater: (draft: EditStyle) => EditStyle) => void,
  patch: Partial<EditStyle>,
): void {
  setDraft((current) => ({ ...current, ...patch }))
}

export function Check({
  label,
  checked,
  onChange,
  description,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  description?: string
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2 rounded-md border border-line/60 bg-void/30 px-2.5 py-2 text-[10px] text-content-muted transition hover:border-line-bright">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#a855f7]"
      />
      <span>
        <span className="block font-semibold text-content">{label}</span>
        {description ? <span className="mt-0.5 block leading-relaxed text-content-faint">{description}</span> : null}
      </span>
    </label>
  )
}

export function FieldLabel({ children }: { children: string }) {
  return <span className="mb-1 block text-[9px] font-semibold text-content-faint">{children}</span>
}

export const selectClass =
  'h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50'

export const checkChipClass = (checked: boolean) =>
  cn(
    'flex cursor-pointer items-center gap-2 rounded-md border px-2 py-1.5 text-[10px] transition',
    checked
      ? 'border-accent/40 bg-accent/10 text-content'
      : 'border-line/60 bg-void/30 text-content-muted hover:border-line-bright',
  )
