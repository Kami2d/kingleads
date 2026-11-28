import { useId, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '../../utils/cn'

interface CollapsibleProps {
  title: string
  description?: string
  icon?: ReactNode
  trailing?: ReactNode
  defaultOpen?: boolean
  children: ReactNode
}

/** Painel recolhível simples, no estilo dos demais componentes do design system. */
export function Collapsible({
  title,
  description,
  icon,
  trailing,
  defaultOpen = false,
  children,
}: CollapsibleProps) {
  const [open, setOpen] = useState(defaultOpen)
  const contentId = useId()

  return (
    <div className="overflow-hidden rounded-[11px] border border-[color:var(--line)] bg-[color:var(--surface-soft)]">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-[color:var(--hover)]"
      >
        {icon ? (
          <span className="grid h-7 w-7 flex-none place-items-center rounded-[7px] bg-[color:var(--bg)] text-[color:var(--accent-ink)] shadow-[var(--shadow-in-sm)]">
            {icon}
          </span>
        ) : null}
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold text-ink">{title}</span>
          {description ? (
            <span className="mt-0.5 block text-[9.5px] leading-snug text-muted">
              {description}
            </span>
          ) : null}
        </span>
        {trailing}
        <ChevronDown
          size={14}
          className={cn('flex-none text-faint transition-transform', open && 'rotate-180')}
        />
      </button>
      {open ? (
        <div id={contentId} className="space-y-3 border-t border-[color:var(--line)] px-3 py-3">
          {children}
        </div>
      ) : null}
    </div>
  )
}
