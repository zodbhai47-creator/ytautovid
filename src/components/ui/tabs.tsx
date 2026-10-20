import { useId, useRef } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface TabItem {
  id: string
  label: string
  icon?: LucideIcon
  badge?: string
}

export interface TabsProps {
  items: TabItem[]
  value: string
  onChange: (id: string) => void
  ariaLabel: string
  variant?: 'underline' | 'pill'
  className?: string
}

export function Tabs({
  items,
  value,
  onChange,
  ariaLabel,
  variant = 'underline',
  className,
}: TabsProps) {
  const baseId = useId()
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  const move = (direction: 1 | -1, index: number) => {
    const next = (index + direction + items.length) % items.length
    const item = items[next]
    if (!item) return
    onChange(item.id)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        variant === 'underline' ? 'border-b border-line/80' : 'rounded-lg border border-line/70 bg-panel/60 p-1',
        className,
      )}
    >
      {items.map((item, index) => {
        const active = item.id === value
        const Icon = item.icon
        return (
          <button
            key={item.id}
            ref={(node) => {
              refs.current[index] = node
            }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${item.id}`}
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight') {
                event.preventDefault()
                move(1, index)
              } else if (event.key === 'ArrowLeft') {
                event.preventDefault()
                move(-1, index)
              } else if (event.key === 'Home') {
                event.preventDefault()
                onChange(items[0]?.id ?? value)
                refs.current[0]?.focus()
              } else if (event.key === 'End') {
                event.preventDefault()
                const last = items.length - 1
                onChange(items[last]?.id ?? value)
                refs.current[last]?.focus()
              }
            }}
            className={cn(
              'relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-semibold transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50',
              variant === 'underline'
                ? cn(
                    '-mb-px h-10 border-b-2 px-3',
                    active
                      ? 'border-accent text-white'
                      : 'border-transparent text-content-muted hover:text-content',
                  )
                : cn(
                    'h-8 rounded-md px-3 text-xs',
                    active ? 'bg-panel-raised text-white shadow-sm' : 'text-content-muted hover:text-content',
                  ),
            )}
          >
            {Icon ? <Icon aria-hidden className="h-4 w-4" /> : null}
            {item.label}
            {item.badge ? (
              <span className="rounded-full border border-line bg-void/60 px-1.5 py-px font-mono text-[10px] text-content-faint">
                {item.badge}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
