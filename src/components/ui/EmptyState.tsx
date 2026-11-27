import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <span className="mb-4 grid h-12 w-12 place-items-center rounded-[12px] bg-[color:var(--bg)] text-[color:var(--text-3)] shadow-[var(--shadow-in-sm)]">
        {icon}
      </span>
      <p className="text-[13px] font-semibold text-ink">{title}</p>
      {description ? (
        <p className="mt-1 max-w-[320px] text-[11.5px] leading-relaxed text-muted">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}
