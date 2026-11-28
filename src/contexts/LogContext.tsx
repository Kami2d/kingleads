'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type LogLevel = 'error' | 'warn' | 'info'

export interface LogEntry {
  id: string
  level: LogLevel
  message: string
  details?: string
  source?: string
  timestamp: string
}

interface LogContextValue {
  logs: LogEntry[]
  clearLogs: () => void
  addLog: (entry: Omit<LogEntry, 'id' | 'timestamp'>) => void
}

const LogContext = createContext<LogContextValue | null>(null)

const MAX_LOGS = 200

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function normalize(value: unknown): string {
  if (value instanceof Error) {
    return value.stack || `${value.name}: ${value.message}`
  }
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

export function LogProvider({ children }: { children: ReactNode }) {
  const [logs, setLogs] = useState<LogEntry[]>([])

  const addLog = useCallback((entry: Omit<LogEntry, 'id' | 'timestamp'>) => {
    setLogs((current) => {
      const next: LogEntry = {
        id: uid(),
        timestamp: new Date().toISOString(),
        ...entry,
      }
      return [next, ...current].slice(0, MAX_LOGS)
    })
  }, [])

  const clearLogs = useCallback(() => setLogs([]), [])

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      addLog({
        level: 'error',
        message: event.message || 'Erro não tratado',
        details: normalize(event.error),
        source: event.filename
          ? `${event.filename}:${event.lineno}:${event.colno}`
          : undefined,
      })
    }

    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason
      addLog({
        level: 'error',
        message:
          reason instanceof Error ? reason.message : 'Promise rejeitada sem tratamento',
        details: normalize(reason),
        source: 'unhandledrejection',
      })
    }

    const originalError = console.error
    const originalWarn = console.warn

    console.error = (...args: unknown[]) => {
      originalError(...args)
      try {
        const message = args.map(normalize).join(' ')
        addLog({
          level: 'error',
          message: message.slice(0, 500) || 'console.error',
          details: message.length > 500 ? message : undefined,
          source: 'console.error',
        })
      } catch {
        // evita loop de logging
      }
    }

    console.warn = (...args: unknown[]) => {
      originalWarn(...args)
      try {
        const message = args.map(normalize).join(' ')
        addLog({
          level: 'warn',
          message: message.slice(0, 500) || 'console.warn',
          details: message.length > 500 ? message : undefined,
          source: 'console.warn',
        })
      } catch {
        // evita loop de logging
      }
    }

    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)

    return () => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
      console.error = originalError
      console.warn = originalWarn
    }
  }, [addLog])

  const value = useMemo(() => ({ logs, clearLogs, addLog }), [logs, clearLogs, addLog])

  return <LogContext.Provider value={value}>{children}</LogContext.Provider>
}

export function useLogs() {
  const context = useContext(LogContext)
  if (!context) throw new Error('useLogs deve ser usado dentro de LogProvider')
  return context
}
