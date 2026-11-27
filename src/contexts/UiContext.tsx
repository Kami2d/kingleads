import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'

interface UiContextValue {
  sidebarCollapsed: boolean
  setSidebarCollapsed: (collapsed: boolean) => void
  toggleSidebar: () => void
  mobileSidebarOpen: boolean
  setMobileSidebarOpen: (open: boolean) => void
  commandOpen: boolean
  setCommandOpen: (open: boolean) => void
  reduceMotion: boolean
  setReduceMotion: (value: boolean) => void
}

const UiContext = createContext<UiContextValue | null>(null)

export function UiProvider({ children }: { children: ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsedState] = useLocalStorage(
    'kingleads:sidebar-collapsed',
    false,
  )
  const [reduceMotion, setReduceMotionState] = useLocalStorage(
    'kingleads:reduce-motion',
    false,
  )
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)

  const setSidebarCollapsed = useCallback(
    (collapsed: boolean) => setSidebarCollapsedState(collapsed),
    [setSidebarCollapsedState],
  )

  const toggleSidebar = useCallback(
    () => setSidebarCollapsedState((current) => !current),
    [setSidebarCollapsedState],
  )

  const setReduceMotion = useCallback(
    (value: boolean) => setReduceMotionState(value),
    [setReduceMotionState],
  )

  useEffect(() => {
    document.documentElement.setAttribute('data-reduce-motion', String(reduceMotion))
  }, [reduceMotion])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen((current) => !current)
      }

      if (event.key === '/' && !typing) {
        event.preventDefault()
        setCommandOpen(true)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <UiContext.Provider
      value={{
        sidebarCollapsed,
        setSidebarCollapsed,
        toggleSidebar,
        mobileSidebarOpen,
        setMobileSidebarOpen,
        commandOpen,
        setCommandOpen,
        reduceMotion,
        setReduceMotion,
      }}
    >
      {children}
    </UiContext.Provider>
  )
}

export function useUi() {
  const context = useContext(UiContext)
  if (!context) throw new Error('useUi deve ser usado dentro de UiProvider')
  return context
}
