import { useNavigate } from 'react-router-dom'
import { Compass, Home } from 'lucide-react'
import { Button } from '@/components/ui'

export function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col items-center justify-center px-6 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-panel text-content-faint">
        <Compass aria-hidden className="h-6 w-6" />
      </span>
      <p className="mt-5 font-mono text-xs uppercase tracking-[0.3em] text-content-faint">Error 404</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">This cut does not exist</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-content-muted">
        The page may have moved, or the project was deleted from this browser.
      </p>
      <Button className="mt-6" onClick={() => navigate('/')}>
        <Home aria-hidden className="h-4 w-4" />
        Back to dashboard
      </Button>
    </div>
  )
}
