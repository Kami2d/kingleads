import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from './contexts/ThemeContext'
import { UiProvider } from './contexts/UiContext'
import { ToastProvider } from './contexts/ToastContext'
import { AppDataProvider } from './contexts/AppDataContext'
import { AppShell } from './components/layout/AppShell'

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

export default function App() {
  return (
    <ThemeProvider>
      <UiProvider>
        <ToastProvider>
          <AppDataProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<AppShell />}>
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
          </AppDataProvider>
        </ToastProvider>
      </UiProvider>
    </ThemeProvider>
  )
}
