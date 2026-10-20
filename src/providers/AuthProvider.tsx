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
import { api } from '@/lib/api'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'offline'

interface AuthContextValue {
  status: AuthStatus
  offlineReason: string | null
  check: () => Promise<void>
  login: (password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

/**
 * UI-only escape hatch for design work without a running /api.
 * Never enabled in production builds and never bypasses the deployed gate.
 */
const DEV_BYPASS = import.meta.env.DEV && import.meta.env.VITE_DEV_BYPASS_AUTH === 'true'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(DEV_BYPASS ? 'authenticated' : 'loading')
  const [offlineReason, setOfflineReason] = useState<string | null>(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const check = useCallback(async () => {
    if (DEV_BYPASS) {
      setStatus('authenticated')
      return
    }

    setStatus('loading')
    setOfflineReason(null)

    try {
      const response = await fetch('/api/me', {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      })
      const isJson = (response.headers.get('content-type') ?? '').includes('application/json')

      if (response.ok && isJson) {
        if (mounted.current) setStatus('authenticated')
        return
      }
      if (response.status === 401) {
        if (mounted.current) setStatus('unauthenticated')
        return
      }

      if (mounted.current) {
        setOfflineReason(
          response.status === 404
            ? 'The /api runtime is not available. Start the app with `npx vercel dev` instead of `npm run dev`.'
            : `The auth API responded with HTTP ${response.status}.`,
        )
        setStatus('offline')
      }
    } catch {
      if (mounted.current) {
        setOfflineReason(
          'The auth API could not be reached. Start the app with `npx vercel dev` so the /api functions are served.',
        )
        setStatus('offline')
      }
    }
  }, [])

  useEffect(() => {
    void check()
  }, [check])

  const login = useCallback(async (password: string) => {
    await api<{ ok: boolean }>('/api/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    })
    setStatus('authenticated')
    setOfflineReason(null)
  }, [])

  const logout = useCallback(async () => {
    try {
      await api<{ ok: boolean }>('/api/logout', { method: 'POST' })
    } finally {
      setStatus('unauthenticated')
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ status, offlineReason, check, login, logout }),
    [status, offlineReason, check, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
