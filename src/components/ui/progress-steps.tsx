import { AlertCircle, Check, Circle, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export type StepStatus = 'todo' | 'running' | 'done' | 'error'

export interface ProgressStep {
  id: string
  label: string
  description?: string
  status: StepStatus
  meta?: string
}

export interface ProgressStepsProps {
  steps: ProgressStep[]
  className?: string
}

const statusStyles: Record<StepStatus, string> = {
  todo: 'border-line bg-panel-alt text-content-faint',
  running: 'border-accent/60 bg-accent/10 text-accent-soft',
  done: 'border-success/40 bg-success/10 text-success',
  error: 'border-danger/50 bg-danger/10 text-danger',
}

export function ProgressSteps({ steps, className }: ProgressStepsProps) {
  return (
    <ol className={cn('space-y-0', className)}>
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1
        return (
          <li key={step.id} className="relative flex gap-3.5 pb-5 last:pb-0">
            {!isLast ? (
              <span
                aria-hidden
                className={cn(
                  'absolute left-[13px] top-7 h-[calc(100%-1.25rem)] w-px',
                  step.status === 'done' ? 'bg-success/30' : 'bg-line',
                )}
              />
            ) : null}

            <span
              className={cn(
                'relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border',
                statusStyles[step.status],
              )}
            >
              {step.status === 'done' ? (
                <Check className="h-3.5 w-3.5" aria-hidden />
              ) : step.status === 'running' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              ) : step.status === 'error' ? (
                <AlertCircle className="h-3.5 w-3.5" aria-hidden />
              ) : (
                <Circle className="h-2.5 w-2.5" aria-hidden />
              )}
            </span>

            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex items-baseline justify-between gap-3">
                <p
                  className={cn(
                    'text-sm font-semibold',
                    step.status === 'todo' ? 'text-content-muted' : 'text-content',
                  )}
                >
                  {step.label}
                  <span className="sr-only">{` — ${step.status}`}</span>
                </p>
                {step.meta ? (
                  <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-content-faint">
                    {step.meta}
                  </span>
                ) : null}
              </div>
              {step.description ? (
                <p className="mt-0.5 text-xs leading-relaxed text-content-faint">{step.description}</p>
              ) : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
