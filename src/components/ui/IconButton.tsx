import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '../../utils/cn'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  children: ReactNode
  size?: 'sm' | 'md'
  ghost?: boolean
  active?: boolean
}

export function IconButton({
  label,
  children,
  size = 'md',
  ghost = false,
  active = false,
  className,
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'icon-btn',
        size === 'sm' && 'icon-btn-sm',
        ghost && 'icon-btn-ghost',
        active && 'is-active',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
