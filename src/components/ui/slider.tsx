import { useId, type CSSProperties } from 'react'
import { cn } from '@/lib/utils'

export interface SliderProps {
  label?: string
  value: number
  min?: number
  max?: number
  step?: number
  suffix?: string
  disabled?: boolean
  className?: string
  onChange: (value: number) => void
}

export function Slider({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  suffix,
  disabled = false,
  className,
  onChange,
}: SliderProps) {
  const id = useId()
  const safeValue = Number.isFinite(value) ? value : min
  const percent = max > min ? ((safeValue - min) / (max - min)) * 100 : 0

  const clamp = (next: number) => {
    if (!Number.isFinite(next)) return min
    return Math.min(max, Math.max(min, next))
  }

  return (
    <div className={cn('w-full', className)}>
      <div className="mb-2 flex items-center justify-between gap-3">
        {label ? (
          <label htmlFor={id} className="text-xs font-semibold text-content-muted">
            {label}
          </label>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            aria-label={label ? `${label} value` : 'Value'}
            value={Number.isFinite(value) ? value : ''}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            onChange={(event) => onChange(clamp(Number(event.target.value)))}
            className="h-7 w-16 rounded-md border border-line bg-void/70 px-2 text-center font-mono text-xs text-content focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-50"
          />
          {suffix ? <span className="text-[11px] text-content-faint">{suffix}</span> : null}
        </div>
      </div>

      <input
        id={id}
        className="ae-range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={safeValue}
        disabled={disabled}
        style={{ '--ae-fill': `${percent}%` } as CSSProperties}
        onChange={(event) => onChange(clamp(Number(event.target.value)))}
      />
    </div>
  )
}
