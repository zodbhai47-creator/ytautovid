import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
  compact?: boolean
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-panel/40 text-center',
        compact ? 'gap-2 px-5 py-8' : 'gap-3 px-6 py-14',
        className,
      )}
    >
      <span
        className={cn(
          'flex items-center justify-center rounded-2xl border border-line bg-panel-alt text-content-faint',
          compact ? 'h-10 w-10' : 'h-12 w-12',
        )}
      >
        <Icon aria-hidden className={compact ? 'h-4.5 w-4.5' : 'h-5 w-5'} />
      </span>
      <div className="max-w-sm">
        <p className={cn('font-bold text-content', compact ? 'text-sm' : 'text-base')}>{title}</p>
        {description ? (
          <p className="mt-1 text-xs leading-relaxed text-content-faint">{description}</p>
        ) : null}
      </div>
      {action ? <div className="mt-1.5">{action}</div> : null}
    </div>
  )
}
