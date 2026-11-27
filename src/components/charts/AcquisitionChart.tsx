import { useId } from 'react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { GlassTooltip } from './GlassTooltip'

interface AcquisitionChartProps {
  labels: string[]
  current: number[]
  previous: number[]
  height?: number
}

export function AcquisitionChart({
  labels,
  current,
  previous,
  height = 262,
}: AcquisitionChartProps) {
  const gradientId = useId().replace(/[:]/g, '')
  const data = labels.map((label, index) => ({
    label,
    atual: current[index] ?? 0,
    anterior: previous[index] ?? 0,
  }))

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 12, right: 8, left: -14, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.32} />
              <stop offset="55%" stopColor="var(--accent)" stopOpacity={0.1} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            stroke="var(--chart-grid)"
            strokeDasharray="3 5"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: 'var(--chart-axis)' }}
            tickLine={false}
            axisLine={false}
            dy={8}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fontSize: 10, fill: 'var(--chart-axis)' }}
            tickLine={false}
            axisLine={false}
            width={52}
            allowDecimals={false}
          />
          <Tooltip
            content={<GlassTooltip />}
            cursor={{ stroke: 'var(--accent-border)', strokeDasharray: '3 4' }}
          />
          <Area
            type="monotone"
            dataKey="atual"
            name="Período atual"
            stroke="var(--accent)"
            strokeWidth={2.4}
            fill={`url(#${gradientId})`}
            activeDot={{
              r: 4,
              strokeWidth: 2.5,
              stroke: 'var(--bg)',
              fill: 'var(--accent)',
            }}
            dot={false}
            animationDuration={950}
            animationEasing="ease-out"
          />
          <Line
            type="monotone"
            dataKey="anterior"
            name="Período anterior"
            stroke="var(--text-3)"
            strokeWidth={1.8}
            strokeDasharray="4 5"
            dot={false}
            activeDot={{ r: 3, strokeWidth: 0, fill: 'var(--text-3)' }}
            animationDuration={950}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
