import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { IconButton } from './IconButton'
import { cn } from '../../utils/cn'

interface DrawerProps {
  open: boolean
  onClose: () => void
  title?: string
  subtitle?: string
  header?: ReactNode
  footer?: ReactNode
  children: ReactNode
  width?: number
  className?: string
  bodyClassName?: string
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  header,
  footer,
  children,
  width = 472,
  className,
  bodyClassName,
}: DrawerProps) {
  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[80]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-[color:var(--overlay)] backdrop-blur-[4px]"
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={title ?? 'Detalhes'}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 330, damping: 34 }}
            className={cn('drawer-panel', className)}
            style={{ width: `min(${width}px, 100vw)` }}
          >
            <div className="relative border-b border-[color:var(--line)] px-5 py-4">
              <div className="pr-10">
                {header ?? (
                  <>
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
                      {title}
                    </h2>
                    {subtitle ? (
                      <p className="mt-0.5 text-[11.5px] text-muted">{subtitle}</p>
                    ) : null}
                  </>
                )}
              </div>
              <IconButton
                label="Fechar painel"
                size="sm"
                ghost
                onClick={onClose}
                className="absolute right-4 top-3.5"
              >
                <X size={16} />
              </IconButton>
            </div>
            <div className={cn('flex-1 overflow-y-auto px-5 py-5', bodyClassName)}>{children}</div>
            {footer ? (
              <div className="border-t border-[color:var(--line)] px-5 py-4">{footer}</div>
            ) : null}
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
