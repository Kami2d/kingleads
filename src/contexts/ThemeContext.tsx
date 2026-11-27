import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Theme } from '../types'

interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

const THEME_STORAGE_KEY = 'kingleads.theme'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('light')
  const [restored, setRestored] = useState(false)
  const transitionTimer = useRef<number | null>(null)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
      if (saved === 'light' || saved === 'dark') setThemeState(saved)
    } catch {
      // Storage indisponível: mantém o tema claro.
    }
    setRestored(true)
  }, [])

  useEffect(() => {
    if (!restored) return

    const root = document.documentElement
    root.setAttribute('data-theme', theme)
    root.style.colorScheme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', theme === 'dark' ? '#20242C' : '#E9EDF2')

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Preferência não persistida; o tema continua aplicado nesta aba.
    }
  }, [theme, restored])

  useEffect(
    () => () => {
      if (transitionTimer.current) window.clearTimeout(transitionTimer.current)
    },
    [],
  )

  const setTheme = useCallback((next: Theme) => {
    setThemeState((current) => {
      if (current !== next) {
        document.documentElement.classList.add('theme-switching')
        if (transitionTimer.current) window.clearTimeout(transitionTimer.current)
        transitionTimer.current = window.setTimeout(() => {
          document.documentElement.classList.remove('theme-switching')
        }, 380)
      }
      return next
    })
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next = current === 'light' ? 'dark' : 'light'
      document.documentElement.classList.add('theme-switching')
      if (transitionTimer.current) window.clearTimeout(transitionTimer.current)
      transitionTimer.current = window.setTimeout(() => {
        document.documentElement.classList.remove('theme-switching')
      }, 380)
      return next
    })
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme deve ser usado dentro de ThemeProvider')
  return context
}
