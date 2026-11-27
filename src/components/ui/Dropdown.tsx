import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useClickOutside } from '../../hooks/useClickOutside'
import { cn } from '../../utils/cn'

interface DropdownProps {
  trigger: ReactNode
  children: (close: () => void) => ReactNode
  align?: 'start' | 'end'
  triggerLabel?: string
  triggerClassName?: string
  panelClassName?: string
  disabled?: boolean
}

export function Dropdown({
  trigger,
  children,
  align = 'end',
  triggerLabel,
  triggerClassName,
  panelClassName,
  disabled,
}: DropdownProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const close = useCallback(() => setOpen(false), [])
  useClickOutside(containerRef, close, open)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, close])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={triggerLabel}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className={cn('inline-flex items-center', triggerClassName)}
      >
        {trigger}
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -5, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: 0.17, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'absolute top-[calc(100%+9px)] z-50 min-w-[190px] rounded-[12px] border border-[color:var(--hairline)] bg-[image:var(--surface-grad)] p-1.5 shadow-[var(--shadow-lg)]',
              align === 'end' ? 'right-0' : 'left-0',
              panelClassName,
            )}
          >
            {children(close)}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

interface DropdownItemProps {
  children: ReactNode
  icon?: ReactNode
  onClick?: () => void
  danger?: boolean
  shortcut?: string
  active?: boolean
}

export function DropdownItem({
  children,
  icon,
  onClick,
  danger,
  shortcut,
  active,
}: DropdownItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-[7px] px-2.5 py-[7px] text-left text-[12px] font-medium text-muted transition-colors duration-150 hover:bg-[color:var(--hover)] hover:text-ink',
        active && 'text-[color:var(--accent-ink)]',
        danger && 'text-[color:var(--danger-ink)] hover:text-[color:var(--danger-ink)]',
      )}
    >
      {icon ? <span className="flex w-4 flex-none justify-center">{icon}</span> : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcut ? <span className="kbd">{shortcut}</span> : null}
    </button>
  )
}

export function DropdownDivider() {
  return <div className="my-1.5 h-px w-full bg-[color:var(--line)]" />
}
