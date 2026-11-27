'use client'

import { Suspense, type ReactNode } from 'react'
import { ThemeProvider } from '@/contexts/ThemeContext'
import { UiProvider } from '@/contexts/UiContext'
import { ToastProvider } from '@/contexts/ToastContext'
import { AuthProvider } from '@/contexts/AuthContext'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <UiProvider>
        <ToastProvider>
          <AuthProvider>
            <Suspense fallback={null}>{children}</Suspense>
          </AuthProvider>
        </ToastProvider>
      </UiProvider>
    </ThemeProvider>
  )
}
