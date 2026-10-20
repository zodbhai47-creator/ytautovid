import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { nanoid } from 'nanoid'
import { cn } from '@/lib/utils'

export type ToastVariant = 'info' | 'success' | 'error' | 'warning'

export interface ToastInput {
  title: string
  description?: string
  variant?: ToastVariant
  duration?: number
}

interface ToastRecord extends Omit<ToastInput, 'duration' | 'variant'> {
  id: string
  variant: ToastVariant
  duration: number
}

type PushToast = (toast: ToastInput) => void

const ToastContext = createContext<PushToast | null>(null)

const icons = {
  info: Info,
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
} satisfies Record<ToastVariant, typeof Info>

const tones: Record<ToastVariant, string> = {
  info: 'text-accent-soft',
  success: 'text-success',
  error: 'text-danger',
  warning: 'text-amber-400',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([])
  const timers = useRef(new Map<string, number>())

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      window.clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const push = useCallback<PushToast>(
    (input) => {
      const toast: ToastRecord = {
        ...input,
        id: nanoid(8),
        variant: input.variant ?? 'info',
        duration: input.duration ?? 4200,
      }
      setToasts((current) => [...current.slice(-3), toast])
      const timer = window.setTimeout(() => dismiss(toast.id), toast.duration)
      timers.current.set(toast.id, timer)
    },
    [dismiss],
  )

  useEffect(() => {
    const active = timers.current
    return () => {
      active.forEach((timer) => window.clearTimeout(timer))
      active.clear()
    }
  }, [])

  const value = useMemo(() => push, [push])

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div
          role="region"
          aria-live="polite"
          aria-label="Notifications"
          className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2"
        >
          {toasts.map((toast) => {
            const Icon = icons[toast.variant]
            return (
              <div
                key={toast.id}
                role="status"
                className="pointer-events-auto flex animate-slide-up items-start gap-3 rounded-xl border border-line bg-panel-alt/95 p-3.5 shadow-panel backdrop-blur"
              >
                <Icon aria-hidden className={cn('mt-0.5 h-4 w-4 shrink-0', tones[toast.variant])} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white">{toast.title}</p>
                  {toast.description ? (
                    <p className="mt-0.5 text-xs leading-relaxed text-content-muted">{toast.description}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => dismiss(toast.id)}
                  className="-m-1 rounded p-1 text-content-faint transition hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            )
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

export function useToast(): PushToast {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside <ToastProvider>')
  return context
}
