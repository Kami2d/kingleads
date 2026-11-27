'use client'

import type { ReactNode } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { AppDataProvider } from '@/contexts/AppDataContext'
import { AppShell } from '@/components/layout/AppShell'
import { FullScreenLoader } from '@/components/layout/FullScreenLoader'
import { Navigate, useLocation } from '@/lib/next-router-compat'

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) return <FullScreenLoader />

  if (!session) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return (
    <AppDataProvider key={session.user.id} user={session.user}>
      <AppShell>{children}</AppShell>
    </AppDataProvider>
  )
}
