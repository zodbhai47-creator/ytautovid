import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function InspectorSection({
  title,
  children,
  action,
}: {
  title: string
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <section className="border-b border-line/60 px-3.5 py-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-content-muted">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
  className,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  suffix?: string
  className?: string
}) {
  return (
    <label className={cn('block min-w-0', className)}>
      <span className="mb-1 block truncate text-[9px] font-semibold text-content-faint">{label}</span>
      <span className="relative block">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={Number.isFinite(value) ? Math.round(value * 1000) / 1000 : 0}
          onChange={(event) => {
            const next = event.target.valueAsNumber
            if (Number.isFinite(next)) {
              onChange(Math.max(min ?? Number.NEGATIVE_INFINITY, Math.min(max ?? Number.POSITIVE_INFINITY, next)))
            }
          }}
          className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 pr-7 font-mono text-[10px] text-content outline-none transition focus:border-accent/50 focus:ring-1 focus:ring-accent/25"
        />
        {suffix ? (
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[8px] text-content-faint">
            {suffix}
          </span>
        ) : null}
      </span>
    </label>
  )
}

export function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[9px] font-semibold text-content-faint">{label}</span>
      <span className="flex h-8 items-center gap-2 rounded-md border border-line bg-panel-alt px-1.5">
        <input
          type="color"
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#a855f7'}
          onChange={(event) => onChange(event.target.value)}
          className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
          aria-label={`${label} color picker`}
        />
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent font-mono text-[10px] text-content outline-none"
          aria-label={label}
        />
      </span>
    </label>
  )
}

export function TextAreaField({
  label,
  value,
  onChange,
  rows = 2,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  rows?: number
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[9px] font-semibold text-content-faint">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        className="w-full resize-y rounded-md border border-line bg-panel-alt px-2 py-1.5 text-[10px] leading-relaxed text-content outline-none transition focus:border-accent/50 focus:ring-1 focus:ring-accent/25"
      />
    </label>
  )
}

export { MiniButton as InspectorButton } from '@/components/editor/panels/PanelParts'
