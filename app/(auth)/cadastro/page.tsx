'use client'

import { useAuth } from '@/contexts/AuthContext'
import { Navigate, useLocation } from '@/lib/next-router-compat'
import { AuthPage } from '@/views/AuthPage'
import { FullScreenLoader } from '@/components/layout/FullScreenLoader'

export default function SignUpPage() {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) return <FullScreenLoader />

  if (session) {
    const requested = (location.state as { from?: unknown } | null)?.from
    const target =
      typeof requested === 'string' && requested.startsWith('/') && !requested.startsWith('//')
        ? requested
        : '/'
    return <Navigate to={target} replace />
  }

  return <AuthPage mode="signup" />
}
