import type { ReactNode } from 'react'
import type { Tone } from '../../types'
import { TONE_STYLES } from '../../data/catalog'
import { cn } from '../../utils/cn'

interface BadgeProps {
  children: ReactNode
  tone?: Tone
  dot?: boolean
  className?: string
}

export function Badge({ children, tone = 'neutral', dot = false, className }: BadgeProps) {
  const styles = TONE_STYLES[tone]
  return (
    <span
      className={cn('badge', className)}
      style={{ color: styles.color, backgroundColor: styles.bg }}
    >
      {dot ? <span className="badge-dot" /> : null}
      {children}
    </span>
  )
}
