import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  Clapperboard,
  Eye,
  EyeOff,
  Film,
  Lock,
  MonitorPlay,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '@/providers/AuthProvider'
import { ServiceUnavailable } from '@/components/layout/GateScreens'
import { Button, Input } from '@/components/ui'
import { ApiError } from '@/lib/api'

const features = [
  { icon: Sparkles, title: 'AI director', text: 'Plans every beat, graphic and map scene.' },
  { icon: Film, title: 'Free footage engine', text: 'Matches shots from eight public archives.' },
  { icon: MonitorPlay, title: 'Browser rendering', text: 'Preview and export from one canvas.' },
]

export function LoginPage() {
  const { status, login, offlineReason, check } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [password, setPassword] = useState('')
  const [reveal, setReveal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [capsLock, setCapsLock] = useState(false)

  const from = (location.state as { from?: string } | null)?.from ?? '/'

  if (status === 'offline') {
    return <ServiceUnavailable reason={offlineReason} onRetry={() => void check()} />
  }
  if (status === 'authenticated') {
    return <Navigate to={from} replace />
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (!password.trim()) {
      setError('Enter your studio password.')
      return
    }

    setSubmitting(true)
    try {
      await login(password)
      navigate(from, { replace: true })
    } catch (cause) {
      if (cause instanceof ApiError) {
        setError(
          cause.status === 429
            ? 'Too many attempts. Wait a few minutes and try again.'
            : cause.message,
        )
      } else {
        setError('Could not reach the login service. Check that `npx vercel dev` is running.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-void lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-line/70 p-12 lg:flex">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-grid opacity-40" />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 top-1/4 h-[420px] w-[420px] rounded-full bg-accent/[0.14] blur-[110px]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 right-0 h-[360px] w-[360px] rounded-full bg-indigo-600/[0.12] blur-[110px]"
        />

        <div className="relative flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent/40 bg-accent/10 shadow-glow-sm">
            <Clapperboard aria-hidden className="h-5 w-5 text-accent-soft" />
          </span>
          <div className="leading-none">
            <p className="text-base font-extrabold tracking-tight text-white">AutoEdit</p>
            <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.28em] text-content-faint">Studio</p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <p className="eyebrow">Private editing studio</p>
          <h1 className="mt-4 text-[2.75rem] font-extrabold leading-[1.06] tracking-tight text-white">
            Cut like a studio.
            <br />
            <span className="bg-gradient-to-r from-accent-soft via-accent to-indigo-400 bg-clip-text text-transparent">
              Without the studio.
            </span>
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-content-muted">
            Drop in raw footage and a rough idea. AutoEdit transcribes it, directs the edit, finds
            footage that matches the words, and hands you a timeline you can still change.
          </p>

          <ul className="mt-8 space-y-4">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <li key={feature.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-panel/60 text-accent-soft">
                    <Icon aria-hidden className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-content">{feature.title}</p>
                    <p className="text-xs text-content-faint">{feature.text}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        <p className="relative max-w-sm text-[11px] leading-relaxed text-content-faint">
          Everything renders locally. No render farm, no editor seat, no uploads to a third-party
          timeline.
        </p>
      </section>

      {/* Gate */}
      <section className="flex min-h-screen flex-col items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm animate-slide-up">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent/40 bg-accent/10">
              <Clapperboard aria-hidden className="h-[18px] w-[18px] text-accent-soft" />
            </span>
            <div className="leading-none">
              <p className="text-sm font-extrabold text-white">AutoEdit</p>
              <p className="mt-1 text-[8px] font-bold uppercase tracking-[0.28em] text-content-faint">
                Studio
              </p>
            </div>
          </div>

          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-accent/30 bg-accent/10 text-accent-soft shadow-glow-sm">
            <Lock aria-hidden className="h-5 w-5" />
          </span>

          <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-white">Welcome back</h2>
          <p className="mt-1.5 text-sm text-content-muted">
            Enter the studio password to open your workspace.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
            <Input
              label="Password"
              type={reveal ? 'text' : 'password'}
              autoFocus
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              leadingIcon={<Lock className="h-4 w-4" />}
              onChange={(event) => {
                setPassword(event.target.value)
                if (error) setError(null)
              }}
              onKeyUp={(event) => setCapsLock(event.getModifierState('CapsLock'))}
              trailing={
                <button
                  type="button"
                  onClick={() => setReveal((current) => !current)}
                  aria-label={reveal ? 'Hide password' : 'Show password'}
                  title={reveal ? 'Hide password' : 'Show password'}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-content-faint transition hover:bg-white/5 hover:text-content"
                >
                  {reveal ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                </button>
              }
            />

            {capsLock ? (
              <p className="text-xs text-amber-400/90">Caps Lock is on.</p>
            ) : null}

            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-danger/30 bg-danger/[0.07] px-3 py-2.5 text-xs leading-relaxed text-danger"
              >
                {error}
              </div>
            ) : null}

            <Button type="submit" size="lg" className="w-full" isLoading={submitting}>
              {submitting ? 'Unlocking…' : 'Unlock studio'}
            </Button>
          </form>

          <div className="mt-7 flex items-start gap-2.5 rounded-lg border border-line/70 bg-panel/50 px-3 py-3">
            <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-success/80" />
            <p className="text-[11px] leading-relaxed text-content-faint">
              API keys stay on the server. This session is signed and expires after 30 days.
            </p>
          </div>

          <p className="mt-6 text-center text-[10px] text-content-faint">
            AutoEdit Studio · v1.0 · Private instance
          </p>
        </div>
      </section>
    </main>
  )
}
