import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

interface SectionHeaderProps {
  title: string
  subtitle?: string
  action?: ReactNode
  icon?: ReactNode
  className?: string
}

export function SectionHeader({ title, subtitle, action, icon, className }: SectionHeaderProps) {
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="flex min-w-0 items-center gap-3">
        {icon ? (
          <span className="grid h-8 w-8 flex-none place-items-center rounded-[8px] bg-[color:var(--bg)] text-[color:var(--accent-ink)] shadow-[var(--shadow-in-sm)]">
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
          {subtitle ? <p className="mt-0.5 text-[11px] text-muted">{subtitle}</p> : null}
        </div>
      </div>
      {action ? <div className="flex flex-none items-center gap-2">{action}</div> : null}
    </div>
  )
}
