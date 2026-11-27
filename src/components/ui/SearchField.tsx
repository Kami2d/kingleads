import { Search, X } from 'lucide-react'
import { cn } from '../../utils/cn'

interface SearchFieldProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  inputClassName?: string
  ariaLabel?: string
}

export function SearchField({
  value,
  onChange,
  placeholder = 'Pesquisar…',
  className,
  inputClassName,
  ariaLabel,
}: SearchFieldProps) {
  return (
    <div className={cn('relative min-w-0 flex-1', className)}>
      <Search
        size={14}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--text-3)]"
      />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className={cn('field pl-8.5 pr-8', inputClassName)}
        style={{ paddingLeft: 34 }}
      />
      {value ? (
        <button
          type="button"
          aria-label="Limpar pesquisa"
          onClick={() => onChange('')}
          className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-[6px] text-[color:var(--text-3)] transition-colors hover:bg-[color:var(--hover)] hover:text-ink"
        >
          <X size={13} />
        </button>
      ) : null}
    </div>
  )
}
