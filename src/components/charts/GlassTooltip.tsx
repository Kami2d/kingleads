import { formatNumber } from '../../utils/format'

interface TooltipEntry {
  name?: string | number
  value?: number | string | Array<number | string>
  color?: string
  dataKey?: string | number
  payload?: Record<string, unknown>
}

interface GlassTooltipProps {
  active?: boolean
  payload?: TooltipEntry[]
  label?: string | number
  valuePrefix?: string
  valueSuffix?: string
  formatter?: (value: number, name: string) => string
}

export function GlassTooltip({
  active,
  payload,
  label,
  valuePrefix = '',
  valueSuffix = '',
  formatter,
}: GlassTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  return (
    <div className="glass-tip">
      {label !== undefined ? (
        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-faint">{label}</p>
      ) : null}
      <div className="mt-1.5 space-y-1.5">
        {payload.map((entry, index) => {
          const raw = Array.isArray(entry.value) ? entry.value[0] : entry.value
          const numeric = Number(raw ?? 0)
          const name = String(entry.name ?? '')
          return (
            <div
              key={`${String(entry.dataKey ?? name)}-${index}`}
              className="flex items-center justify-between gap-5"
            >
              <span className="flex items-center gap-1.5 text-[10.5px] text-muted">
                <span
                  className="legend-dot"
                  style={{ backgroundColor: entry.color ?? 'var(--accent)' }}
                />
                {name}
              </span>
              <span className="text-[11px] font-semibold tabular-nums text-ink">
                {formatter
                  ? formatter(numeric, name)
                  : `${valuePrefix}${formatNumber(numeric)}${valueSuffix}`}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
