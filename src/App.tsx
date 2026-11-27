import { lazy, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Crown, LoaderCircle } from 'lucide-react'
import { ThemeProvider } from './contexts/ThemeContext'
import { UiProvider } from './contexts/UiContext'
import { ToastProvider } from './contexts/ToastContext'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { AppDataProvider } from './contexts/AppDataContext'
import { AppShell } from './components/layout/AppShell'
import { AuthPage } from './pages/AuthPage'

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })),
)
const LeadsPage = lazy(() =>
  import('./pages/LeadsPage').then((module) => ({ default: module.LeadsPage })),
)
const CrmPage = lazy(() =>
  import('./pages/CrmPage').then((module) => ({ default: module.CrmPage })),
)
const AgendaPage = lazy(() =>
  import('./pages/AgendaPage').then((module) => ({ default: module.AgendaPage })),
)
const ProjectsPage = lazy(() =>
  import('./pages/ProjectsPage').then((module) => ({ default: module.ProjectsPage })),
)
const AgentPage = lazy(() =>
  import('./pages/AgentPage').then((module) => ({ default: module.AgentPage })),
)
const ChargesPage = lazy(() =>
  import('./pages/ChargesPage').then((module) => ({ default: module.ChargesPage })),
)
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })),
)
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })),
)

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[color:var(--bg)]">
      <div className="flex flex-col items-center gap-4">
        <span className="logo-mark">
          <Crown size={18} strokeWidth={2.2} />
        </span>
        <LoaderCircle size={18} className="animate-spin text-[color:var(--accent-ink)]" />
        <span className="brand-font text-[13px] text-ink">KingLeads</span>
      </div>
    </div>
  )
}

/** Rotas públicas: quem já está autenticado não vê login/cadastro. */
function GuestRoute({ children }: { children: ReactNode }) {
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

  return <>{children}</>
}

/** Guarda todas as rotas do workspace. Sem sessão válida, nada é renderizado. */
function ProtectedLayout() {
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
      <AppShell />
    </AppDataProvider>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <UiProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                <Route
                  path="/login"
                  element={
                    <GuestRoute>
                      <AuthPage mode="login" />
                    </GuestRoute>
                  }
                />
                <Route
                  path="/cadastro"
                  element={
                    <GuestRoute>
                      <AuthPage mode="signup" />
                    </GuestRoute>
                  }
                />
                <Route element={<ProtectedLayout />}>
                  <Route index element={<DashboardPage />} />
                  <Route path="leads" element={<LeadsPage />} />
                  <Route path="crm" element={<CrmPage />} />
                  <Route path="agendamentos" element={<AgendaPage />} />
                  <Route path="projetos" element={<ProjectsPage />} />
                  <Route path="agente-ia" element={<AgentPage />} />
                  <Route path="cobrancas" element={<ChargesPage />} />
                  <Route path="configuracoes" element={<SettingsPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </UiProvider>
    </ThemeProvider>
  )
}
