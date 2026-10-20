import { useId } from 'react'
import { cn } from '@/lib/utils'

export interface ToggleProps {
  checked: boolean
  label: string
  description?: string
  disabled?: boolean
  hideLabel?: boolean
  className?: string
  onChange: (checked: boolean) => void
}

export function Toggle({
  checked,
  label,
  description,
  disabled = false,
  hideLabel = false,
  className,
  onChange,
}: ToggleProps) {
  const id = useId()
  const descriptionId = description ? `${id}-description` : undefined

  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <label
          htmlFor={id}
          className={cn('cursor-pointer text-sm font-semibold text-content', hideLabel && 'sr-only')}
        >
          {label}
        </label>
        {description ? (
          <p id={descriptionId} className="mt-0.5 text-xs leading-relaxed text-content-faint">
            {description}
          </p>
        ) : null}
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={descriptionId}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 h-6 w-10 shrink-0 rounded-full border transition-colors duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-soft focus-visible:ring-offset-2 focus-visible:ring-offset-void',
          'disabled:cursor-not-allowed disabled:opacity-40',
          checked ? 'border-accent/70 bg-accent/80' : 'border-line bg-panel-raised',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'absolute top-0.5 h-[18px] w-[18px] rounded-full bg-white shadow transition-transform duration-150',
            checked ? 'translate-x-[19px]' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  )
}
