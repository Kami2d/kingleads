import { motion } from 'framer-motion'
import type { Tone } from '../../types'
import { TONE_HEX } from '../../data/catalog'
import { cn } from '../../utils/cn'

interface ProgressProps {
  value: number
  tone?: Tone
  color?: string
  height?: number
  className?: string
  delay?: number
}

export function Progress({
  value,
  tone = 'accent',
  color,
  height = 7,
  className,
  delay = 0,
}: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, value))
  const fill = color ?? TONE_HEX[tone]

  return (
    <div
      className={cn(
        'w-full overflow-hidden rounded-[6px] bg-[color:var(--bg)] shadow-[var(--shadow-in-sm)]',
        className,
      )}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay }}
        className="h-full rounded-[6px]"
        style={{
          background: `linear-gradient(90deg, ${fill}b8, ${fill})`,
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.3)',
        }}
      />
    </div>
  )
}
