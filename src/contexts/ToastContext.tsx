import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { CircleCheck, CircleExclamationPoint, Info, X } from 'lucide-react'
import { uid } from '../utils/id'
import { cn } from '../utils/cn'

type ToastTone = 'success' | 'error' | 'info'

interface ToastOptions {
  title: string
  description?: string
  tone?: ToastTone
  duration?: number
}

interface ToastItem extends ToastOptions {
  id: string
}

interface ToastContextValue {
  toast: (options: ToastOptions) => string
  dismiss: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const toneStyles: Record<ToastTone, { color: string; bg: string }> = {
  success: { color: 'var(--success-ink)', bg: 'var(--success-soft)' },
  error: { color: 'var(--danger-ink)', bg: 'var(--danger-soft)' },
  info: { color: 'var(--accent-ink)', bg: 'var(--accent-soft)' },
}

function ToastIcon({ tone }: { tone: ToastTone }) {
  if (tone === 'success') return <CircleCheck size={17} strokeWidth={2} />
  if (tone === 'error') return <CircleExclamationPoint size={17} strokeWidth={2} />
  return <Info size={17} strokeWidth={2} />
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [mounted, setMounted] = useState(false)
  const timers = useRef(new Map<string, number>())

  useEffect(() => setMounted(true), [])

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id)
    if (timer) {
      window.clearTimeout(timer)
      timers.current.delete(id)
    }
    setToasts((current) => current.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback(
    ({ title, description, tone = 'success', duration = 4200 }: ToastOptions) => {
      const id = uid('toast')
      setToasts((current) => [...current.slice(-3), { id, title, description, tone, duration }])
      const timer = window.setTimeout(() => dismiss(id), duration)
      timers.current.set(id, timer)
      return id
    },
    [dismiss],
  )

  useEffect(() => {
    const activeTimers = timers.current
    return () => {
      activeTimers.forEach((timer) => window.clearTimeout(timer))
      activeTimers.clear()
    }
  }, [])

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      {mounted
        ? createPortal(
        <div
          aria-live="polite"
          className="pointer-events-none fixed bottom-5 right-5 z-[130] flex w-[calc(100%-2rem)] max-w-[380px] flex-col gap-2.5 sm:bottom-6 sm:right-6"
        >
          <AnimatePresence initial={false}>
            {toasts.map((item) => {
              const tone = item.tone ?? 'success'
              const styles = toneStyles[tone]
              return (
                <motion.div
                  key={item.id}
                  layout
                  role={tone === 'error' ? 'alert' : 'status'}
                  initial={{ opacity: 0, y: 18, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="pointer-events-auto relative overflow-hidden rounded-[12px] border border-[color:var(--hairline)] bg-[image:var(--surface-grad)] p-3.5 shadow-[var(--shadow-lg)]"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="mt-0.5 grid h-8 w-8 flex-none place-items-center rounded-[8px]"
                      style={{ background: styles.bg, color: styles.color }}
                    >
                      <ToastIcon tone={tone} />
                    </span>
                    <div className="min-w-0 flex-1 pr-5">
                      <p className="text-[12.5px] font-semibold text-ink">{item.title}</p>
                      {item.description ? (
                        <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">
                          {item.description}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      aria-label="Fechar notificação"
                      onClick={() => dismiss(item.id)}
                      className="icon-btn icon-btn-sm icon-btn-ghost absolute right-2 top-2 text-muted"
                    >
                      <X size={13} />
                    </button>
                  </div>
                  <motion.span
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{ duration: (item.duration ?? 4200) / 1000, ease: 'linear' }}
                    className={cn('absolute bottom-0 left-0 h-[2px] w-full origin-left opacity-50')}
                    style={{ background: styles.color }}
                  />
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>,
        document.body,
        )
        : null}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast deve ser usado dentro de ToastProvider')
  return context
}
