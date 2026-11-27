import { Globe, MoreHorizontal, UserPlus } from 'lucide-react'
import { motion } from 'framer-motion'
import type { LeadOrigin, SourceItem, Tone } from '../../types'
import { TONE_HEX, TONE_STYLES } from '../../data/catalog'
import { BrandIcon } from '../ui/BrandIcon'
import { formatNumber } from '../../utils/format'

const SOURCE_TONE: Record<LeadOrigin, Tone> = {
  instagram: 'violet',
  whatsapp: 'success',
  indicacao: 'accent',
  site: 'warning',
  outros: 'neutral',
}

function SourceIcon({ origin }: { origin: LeadOrigin }) {
  if (origin === 'instagram') return <BrandIcon name="instagram" size={15} />
  if (origin === 'whatsapp') return <BrandIcon name="whatsapp" size={15} />
  if (origin === 'site') return <Globe size={15} />
  if (origin === 'indicacao') return <UserPlus size={15} />
  return <MoreHorizontal size={15} />
}

interface SourcesChartProps {
  sources: SourceItem[]
}

export function SourcesChart({ sources }: SourcesChartProps) {
  return (
    <div className="space-y-2.5">
      {sources.map((source, index) => {
        const tone = SOURCE_TONE[source.origin]
        const styles = TONE_STYLES[tone]
        const fill = TONE_HEX[tone]

        return (
          <div
            key={source.origin}
            className="group flex items-center gap-3 rounded-[9px] px-1 py-1 transition-colors hover:bg-[color:var(--hover)]"
          >
            <span
              className="grid h-8 w-8 flex-none place-items-center rounded-[8px]"
              style={{ background: styles.bg, color: styles.color }}
            >
              <SourceIcon origin={source.origin} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-[11.5px] font-medium text-ink">
                  {source.label}
                </span>
                <span className="flex-none text-[10px] tabular-nums text-muted">
                  {formatNumber(source.value)}
                  <span className="ml-1.5 text-faint">{source.percent}%</span>
                </span>
              </div>
              <div
                className="mt-1.5 h-[5px] overflow-hidden rounded-full"
                style={{ background: 'var(--bg)', boxShadow: 'var(--shadow-in-sm)' }}
              >
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${source.percent}%` }}
                  transition={{
                    duration: 0.75,
                    delay: 0.06 * index,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="h-full rounded-full"
                  style={{ background: `linear-gradient(90deg, ${fill}99, ${fill})` }}
                />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
