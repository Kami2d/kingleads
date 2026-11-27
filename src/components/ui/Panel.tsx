import type { ReactNode } from 'react'
import { SectionHeader } from './SectionHeader'
import { cn } from '../../utils/cn'

interface PanelProps {
  title: string
  subtitle?: string
  icon?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}

export function Panel({
  title,
  subtitle,
  icon,
  action,
  children,
  className,
  bodyClassName,
}: PanelProps) {
  return (
    <section className={cn('card flex flex-col', className)}>
      <div className="flex-none px-4 pt-4 sm:px-5">
        <SectionHeader title={title} subtitle={subtitle} icon={icon} action={action} />
      </div>
      <div className={cn('min-w-0 flex-1 px-4 pb-4 pt-3.5 sm:px-5 sm:pb-5', bodyClassName)}>
        {children}
      </div>
    </section>
  )
}
