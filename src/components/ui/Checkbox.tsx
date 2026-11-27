import { Check } from 'lucide-react'
import { cn } from '../../utils/cn'

interface CheckboxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
  disabled?: boolean
  className?: string
  labelClassName?: string
}

export function Checkbox({
  checked,
  onChange,
  label,
  disabled,
  className,
  labelClassName,
}: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label ?? 'Selecionar'}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation()
        onChange(!checked)
      }}
      className={cn(
        'inline-flex items-center gap-2.5 text-left disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
    >
      <span className="check" data-checked={checked}>
        {checked ? <Check size={11} strokeWidth={3.2} /> : null}
      </span>
      {label ? (
        <span className={cn('text-[12px] text-muted', labelClassName)}>{label}</span>
      ) : null}
    </button>
  )
}
