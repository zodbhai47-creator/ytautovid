import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/providers/AuthProvider'
import { ServiceUnavailable, Splash } from '@/components/layout/GateScreens'

export function ProtectedRoute() {
  const { status, offlineReason, check } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <Splash />
  if (status === 'offline') return <ServiceUnavailable reason={offlineReason} onRetry={() => void check()} />
  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
