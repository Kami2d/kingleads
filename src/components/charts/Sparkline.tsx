import { useId } from 'react'
import { cn } from '../../utils/cn'

interface SparklineProps {
  values: number[]
  color?: string
  height?: number
  className?: string
  strokeWidth?: number
}

function smoothPath(points: Array<[number, number]>) {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0][0]} ${points[0][1]}`
  let path = `M ${points[0][0]} ${points[0][1]}`
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index]
    const next = points[index + 1]
    const middle = (current[0] + next[0]) / 2
    path += ` C ${middle} ${current[1]}, ${middle} ${next[1]}, ${next[0]} ${next[1]}`
  }
  return path
}

export function Sparkline({
  values,
  color = 'var(--accent)',
  height = 36,
  className,
  strokeWidth = 1.9,
}: SparklineProps) {
  const gradientId = useId().replace(/[:]/g, '')
  if (values.length < 2) return <div style={{ height }} aria-hidden="true" />

  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const points = values.map<[number, number]>((value, index) => [
    (index / (values.length - 1)) * 100,
    92 - ((value - min) / range) * 76,
  ])
  const line = smoothPath(points)
  const area = `${line} L 100 100 L 0 100 Z`

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ height }}
      className={cn('w-full overflow-visible', className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
