import { Suspense, useEffect, type ReactNode } from 'react'
import { useLocation } from '@/lib/next-router-compat'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Database } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { CommandPalette } from './CommandPalette'
import { Skeleton } from '../ui/Skeleton'
import { useUi } from '../../contexts/UiContext'
import { useAppData } from '../../contexts/AppDataContext'
import { useMediaQuery } from '../../hooks/useMediaQuery'

function PageSkeleton() {
  return (
    <div className="space-y-5">
      <div>
        <Skeleton className="h-7 w-52" />
        <Skeleton className="mt-2.5 h-3.5 w-80 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="card p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-32" />
            <Skeleton className="mt-4 h-9 w-full" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="card p-4 xl:col-span-2">
          <Skeleton className="h-[250px] w-full" />
        </div>
        <div className="card p-4">
          <Skeleton className="h-[250px] w-full" />
        </div>
      </div>
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const {
    sidebarCollapsed,
    toggleSidebar,
    mobileSidebarOpen,
    setMobileSidebarOpen,
  } = useUi()
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const collapsed = isDesktop && sidebarCollapsed
  const location = useLocation()
  const { dataState } = useAppData()

  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [location.pathname, setMobileSidebarOpen])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileSidebarOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [setMobileSidebarOpen])

  return (
    <div className="app-shell" data-collapsed={collapsed}>
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onToggleCollapse={toggleSidebar}
      />

      <div className="app-main min-w-0">
        <Header />
        <main className="min-w-0 flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 9 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="page-container"
            >
              {!dataState.configured ? (
                <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[11px] border border-[color:var(--line-strong)] bg-[color:var(--warning-soft)] px-3.5 py-2.5 text-[10.5px] text-ink">
                  <Database size={14} className="flex-none text-[color:var(--warning-ink)]" />
                  <span>
                    Supabase não configurado. Preencha{' '}
                    <strong>NEXT_PUBLIC_SUPABASE_URL</strong> e{' '}
                    <strong>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</strong> no arquivo{' '}
                    <code>.env</code> para
                    salvar os dados na nuvem.
                  </span>
                </div>
              ) : null}
              {dataState.error ? (
                <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[11px] border border-[color:var(--line-strong)] bg-[color:var(--danger-soft)] px-3.5 py-2.5 text-[10.5px] text-ink">
                  <AlertTriangle size={14} className="flex-none text-[color:var(--danger-ink)]" />
                  <span>
                    <strong>Falha ao sincronizar:</strong> {dataState.error}
                  </span>
                </div>
              ) : null}
              {dataState.loading ? (
                <PageSkeleton />
              ) : (
                <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <CommandPalette />
    </div>
  )
}
