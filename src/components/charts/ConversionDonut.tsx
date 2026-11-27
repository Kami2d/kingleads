import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import { formatNumber, formatPercent } from '../../utils/format'

interface ConversionDonutProps {
  converted: number
  open: number
  height?: number
}

export function ConversionDonut({ converted, open, height = 196 }: ConversionDonutProps) {
  const total = converted + open
  const rate = total > 0 ? (converted / total) * 100 : 0
  const data = [
    { name: 'Convertidos', value: converted },
    { name: 'Em aberto', value: open },
  ]

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="69%"
              outerRadius="91%"
              startAngle={90}
              endAngle={-270}
              paddingAngle={3}
              cornerRadius={8}
              stroke="none"
              animationDuration={1000}
              animationEasing="ease-out"
            >
              <Cell fill="var(--success)" />
              <Cell fill="var(--donut-track)" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="text-center">
            <p className="text-[27px] font-semibold leading-none tracking-[-0.05em] tabular-nums text-ink">
              {formatPercent(rate)}
            </p>
            <p className="mt-1.5 text-[9.5px] font-medium uppercase tracking-[0.12em] text-faint">
              convertidos
            </p>
          </div>
        </div>
      </div>

      <div className="mt-2 grid w-full grid-cols-2 gap-2">
        <div className="inset-surface px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-[9.5px] font-medium text-muted">
            <span className="legend-dot" style={{ background: 'var(--success)' }} />
            Convertidos
          </p>
          <p className="mt-1 text-[15px] font-semibold tabular-nums text-ink">
            {formatNumber(converted)}
          </p>
        </div>
        <div className="inset-surface px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-[9.5px] font-medium text-muted">
            <span className="legend-dot" style={{ background: 'var(--donut-track)' }} />
            Em aberto
          </p>
          <p className="mt-1 text-[15px] font-semibold tabular-nums text-ink">
            {formatNumber(open)}
          </p>
        </div>
      </div>
    </div>
  )
}
