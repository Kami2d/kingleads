import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight, Ellipsis } from 'lucide-react'
import type { DashboardKpi } from '../../types'
import { Sparkline } from '../charts/Sparkline'
import { formatDelta } from '../../utils/format'

interface KpiCardProps {
  kpi: DashboardKpi
  icon: ReactNode
  color: string
  index?: number
}

export function KpiCard({ kpi, icon, color, index = 0 }: KpiCardProps) {
  const positive = kpi.delta >= 0

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }}
      className="card card-hover overflow-hidden p-4 sm:p-[18px]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[10.5px] font-medium uppercase tracking-[0.09em] text-faint">
            {kpi.label}
          </p>
          <p className="mt-2 text-[25px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-ink">
            {kpi.value}
          </p>
        </div>
        <span
          className="grid h-9 w-9 flex-none place-items-center rounded-[10px]"
          style={{
            color,
            backgroundColor: `color-mix(in srgb, ${color} 14%, transparent)`,
            boxShadow: 'inset 0 1px 0 var(--hairline), var(--shadow-xs)',
          }}
        >
          {icon}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <span
          className="inline-flex items-center gap-0.5 rounded-[6px] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums"
          style={{
            color: positive ? 'var(--success-ink)' : 'var(--danger-ink)',
            backgroundColor: positive ? 'var(--success-soft)' : 'var(--danger-soft)',
          }}
        >
          {positive ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
          {formatDelta(kpi.delta)}
        </span>
        <span className="text-[9.5px] text-faint">vs. período anterior</span>
        <Ellipsis size={14} className="ml-auto text-faint opacity-60" />
      </div>

      <Sparkline values={kpi.spark} color={color} height={38} className="mt-3" />
    </motion.article>
  )
}
