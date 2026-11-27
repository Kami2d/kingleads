import { motion } from 'framer-motion'
import type { FunnelStage } from '../../types'
import { TONE_HEX, TONE_STYLES } from '../../data/catalog'
import { formatNumber, formatPercent } from '../../utils/format'

interface FunnelChartProps {
  stages: FunnelStage[]
}

export function FunnelChart({ stages }: FunnelChartProps) {
  const max = Math.max(...stages.map((stage) => stage.value), 1)

  return (
    <div className="space-y-3.5">
      {stages.map((stage, index) => {
        const width = Math.max(9, (stage.value / max) * 100)
        const previous = index > 0 ? stages[index - 1].value : null
        const rate = previous && previous > 0 ? (stage.value / previous) * 100 : null
        const styles = TONE_STYLES[stage.tone]
        const fill = TONE_HEX[stage.tone]

        return (
          <div key={stage.label}>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2 text-[11px] font-medium text-muted">
                <span
                  className="h-1.5 w-1.5 flex-none rounded-full"
                  style={{ background: fill }}
                />
                <span className="truncate">{stage.label}</span>
              </span>
              <span className="flex flex-none items-center gap-2">
                {rate !== null ? (
                  <span className="text-[9.5px] tabular-nums text-faint">
                    {formatPercent(rate, 0)}
                  </span>
                ) : null}
                <span className="text-[11px] font-semibold tabular-nums text-ink">
                  {formatNumber(stage.value)}
                </span>
              </span>
            </div>
            <div
              className="h-[26px] w-full overflow-hidden rounded-[7px] p-[3px]"
              style={{ background: 'var(--bg)', boxShadow: 'var(--shadow-in-sm)' }}
            >
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${width}%` }}
                transition={{
                  duration: 0.8,
                  delay: 0.08 * index,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex h-full items-center justify-end rounded-[5px] pr-2"
                style={{
                  background: `linear-gradient(90deg, ${fill}bf, ${fill})`,
                  boxShadow: `2px 2px 6px ${styles.bg}, inset 0 1px 0 rgba(255,255,255,0.24)`,
                }}
              >
                {width > 26 ? (
                  <span className="text-[9px] font-semibold tabular-nums text-white/90">
                    {formatNumber(stage.value)}
                  </span>
                ) : null}
              </motion.div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
