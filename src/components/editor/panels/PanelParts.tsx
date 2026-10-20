import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function PanelTitle({
  title,
  detail,
  action,
}: {
  title: string
  detail?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-3 flex items-start justify-between gap-2">
      <div className="min-w-0">
        <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-content">{title}</h3>
        {detail ? <p className="mt-1 text-[11px] leading-relaxed text-content-faint">{detail}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function MiniButton({
  children,
  active = false,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[10px] font-bold transition disabled:pointer-events-none disabled:opacity-35',
        active
          ? 'border-accent/50 bg-accent/15 text-accent-soft'
          : 'border-line bg-panel-alt text-content-muted hover:border-line-bright hover:bg-panel-raised hover:text-white',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function PanelEmpty({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
  return (
    <div className="rounded-xl border border-dashed border-line/80 bg-panel-alt/40 px-4 py-6 text-center">
      <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-content-faint">
        {icon}
      </div>
      <p className="text-xs font-bold text-content">{title}</p>
      <p className="mt-1 text-[11px] leading-relaxed text-content-faint">{detail}</p>
    </div>
  )
}
