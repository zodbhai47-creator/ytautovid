import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface TooltipProps {
  label: string
  children: ReactNode
  side?: 'top' | 'bottom'
  className?: string
}

/**
 * Visual hint for an icon-only control. The trigger still owns its accessible
 * name, so the bubble is decorative and never replaces `aria-label`.
 */
export function Tooltip({ label, children, side = 'top', className }: TooltipProps) {
  return (
    <span className={cn('group/tooltip relative inline-flex', className)}>
      {children}
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute left-1/2 z-50 w-max max-w-48 -translate-x-1/2 rounded-md border border-line-bright bg-void/95 px-2 py-1',
          'text-center text-[10px] font-semibold leading-snug text-content shadow-panel backdrop-blur',
          'opacity-0 transition-opacity duration-150 group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100',
          side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
        )}
      >
        {label}
      </span>
    </span>
  )
}
