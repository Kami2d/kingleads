import type { Charge, DashboardPeriod, Deal, Lead, PeriodKey, TeamMember } from '../types'
import { LEAD_ORIGIN_META } from '../data/catalog'
import { addDays, formatShortDate, formatWeekday, parseDate, startOfDay } from '../utils/date'
import { formatCurrency, formatNumber, formatPercent } from '../utils/format'

interface Bounds {
  start: number
  end: number
}

interface DashboardInput {
  leads: Lead[]
  deals: Deal[]
  charges: Charge[]
  period: PeriodKey
  rangeStart: string
  rangeEnd: string
}

const DAY = 86_400_000

function endOfDay(date: Date) {
  const next = new Date(date)
  next.setHours(23, 59, 59, 999)
  return next
}

function bounds(from: Date, to: Date): Bounds {
  return { start: startOfDay(from).getTime(), end: endOfDay(to).getTime() }
}

function periodBounds(period: PeriodKey, rangeStart: string, rangeEnd: string) {
  const today = startOfDay(new Date())
  const daysAgo = (days: number) => addDays(today, -days)

  switch (period) {
    case 'hoje':
      return { current: bounds(today, today), previous: bounds(daysAgo(1), daysAgo(1)) }
    case '7d':
      return { current: bounds(daysAgo(6), today), previous: bounds(daysAgo(13), daysAgo(7)) }
    case '30d':
      return { current: bounds(daysAgo(29), today), previous: bounds(daysAgo(59), daysAgo(30)) }
    case '90d':
      return { current: bounds(daysAgo(89), today), previous: bounds(daysAgo(179), daysAgo(90)) }
    case 'personalizado': {
      const start = parseDate(rangeStart)
      const end = parseDate(rangeEnd)
      const span = Math.max(
        1,
        Math.round((endOfDay(end).getTime() - startOfDay(start).getTime()) / DAY) + 1,
      )
      return {
        current: bounds(start, end),
        previous: bounds(addDays(startOfDay(start), -span), addDays(startOfDay(start), -1)),
      }
    }
  }
}

interface Buckets {
  labels: string[]
  indexOf: (timestamp: number) => number
}

function bucketsFor(period: PeriodKey, range: Bounds): Buckets {
  if (period === 'hoje') {
    const labels = Array.from({ length: 11 }, (_, index) => `${String(index + 8).padStart(2, '0')}h`)
    return {
      labels,
      indexOf: (timestamp) => {
        const hour = new Date(timestamp).getHours()
        return Math.min(10, Math.max(0, hour - 8))
      },
    }
  }

  const count = 7
  const span = Math.max(1, range.end - range.start)
  const labels = Array.from({ length: count }, (_, index) => {
    const date = new Date(range.start + ((index + 1) * span) / count - 1)
    return period === '7d' ? formatWeekday(date) : formatShortDate(date)
  })

  return {
    labels,
    indexOf: (timestamp) => {
      if (timestamp <= range.start) return 0
      if (timestamp >= range.end) return count - 1
      return Math.min(count - 1, Math.floor(((timestamp - range.start) / span) * count))
    },
  }
}

const within = (timestamp: number, range: Bounds) =>
  timestamp >= range.start && timestamp <= range.end

const growth = (current: number, previous: number) =>
  previous > 0 ? ((current - previous) / previous) * 100 : 0

const chargeTimestamp = (charge: Charge) => parseDate(charge.paidAt ?? charge.dueDate).getTime()

export function buildDashboardData({
  leads,
  deals,
  charges,
  period,
  rangeStart,
  rangeEnd,
}: DashboardInput): DashboardPeriod {
  const { current, previous } = periodBounds(period, rangeStart, rangeEnd)
  const currentBuckets = bucketsFor(period, current)
  const previousBuckets = bucketsFor(period, previous)
  const size = currentBuckets.labels.length

  const currentLeadSeries = Array<number>(size).fill(0)
  const previousLeadSeries = Array<number>(size).fill(0)
  const currentConvertedSeries = Array<number>(size).fill(0)
  const previousConvertedSeries = Array<number>(size).fill(0)
  const currentRevenueSeries = Array<number>(size).fill(0)
  const previousRevenueSeries = Array<number>(size).fill(0)

  let currentLeads = 0
  let previousLeads = 0
  let currentConverted = 0
  let previousConverted = 0

  for (const lead of leads) {
    const timestamp = parseDate(lead.createdAt).getTime()
    const converted = lead.status === 'convertido'

    if (within(timestamp, current)) {
      currentLeads += 1
      currentLeadSeries[currentBuckets.indexOf(timestamp)] += 1
      if (converted) {
        currentConverted += 1
        currentConvertedSeries[currentBuckets.indexOf(timestamp)] += 1
      }
    } else if (within(timestamp, previous)) {
      previousLeads += 1
      previousLeadSeries[previousBuckets.indexOf(timestamp)] += 1
      if (converted) {
        previousConverted += 1
        previousConvertedSeries[previousBuckets.indexOf(timestamp)] += 1
      }
    }
  }

  let currentRevenue = 0
  let previousRevenue = 0

  for (const charge of charges) {
    if (charge.status !== 'pago') continue
    const timestamp = chargeTimestamp(charge)

    if (within(timestamp, current)) {
      currentRevenue += charge.value
      currentRevenueSeries[currentBuckets.indexOf(timestamp)] += charge.value
    } else if (within(timestamp, previous)) {
      previousRevenue += charge.value
      previousRevenueSeries[previousBuckets.indexOf(timestamp)] += charge.value
    }
  }

  const currentRate = currentLeads > 0 ? (currentConverted / currentLeads) * 100 : 0
  const previousRate = previousLeads > 0 ? (previousConverted / previousLeads) * 100 : 0
  const rateSeries = (converted: number[], total: number[]) =>
    converted.map((value, index) => (total[index] > 0 ? (value / total[index]) * 100 : 0))

  const periodDeals = deals.filter((deal) => within(parseDate(deal.createdAt).getTime(), current))
  const periodLeads = leads.filter((lead) => within(parseDate(lead.createdAt).getTime(), current))

  const funnel = [
    { label: 'Novo lead', value: periodDeals.length, tone: 'accent' as const },
    {
      label: 'Contato realizado',
      value: periodDeals.filter((deal) => deal.stage !== 'novo_contato').length,
      tone: 'violet' as const,
    },
    {
      label: 'Em negociação',
      value: periodDeals.filter((deal) =>
        ['negociacao', 'proposta', 'fechado'].includes(deal.stage),
      ).length,
      tone: 'accent' as const,
    },
    {
      label: 'Proposta enviada',
      value: periodDeals.filter((deal) => ['proposta', 'fechado'].includes(deal.stage)).length,
      tone: 'warning' as const,
    },
    {
      label: 'Convertido',
      value: periodDeals.filter((deal) => deal.stage === 'fechado').length,
      tone: 'success' as const,
    },
    {
      label: 'Perdido',
      value: periodDeals.filter((deal) => deal.stage === 'perdido').length,
      tone: 'danger' as const,
    },
  ]

  const origins = Object.keys(LEAD_ORIGIN_META) as Array<keyof typeof LEAD_ORIGIN_META>
  const sources = origins.map((origin) => {
    const value = periodLeads.filter((lead) => lead.origin === origin).length
    return {
      origin,
      label: LEAD_ORIGIN_META[origin].label,
      value,
      percent: currentLeads > 0 ? (value / currentLeads) * 100 : 0,
    }
  })

  return {
    labels: currentBuckets.labels,
    current: currentLeadSeries,
    previous: previousLeadSeries,
    kpis: [
      {
        id: 'leads',
        label: 'Total de leads',
        value: formatNumber(currentLeads),
        delta: growth(currentLeads, previousLeads),
        spark: currentLeadSeries,
      },
      {
        id: 'converted',
        label: 'Clientes convertidos',
        value: formatNumber(currentConverted),
        delta: growth(currentConverted, previousConverted),
        spark: currentConvertedSeries,
      },
      {
        id: 'conversion',
        label: 'Taxa de conversão',
        value: formatPercent(currentRate),
        delta: currentRate - previousRate,
        spark: rateSeries(currentConvertedSeries, currentLeadSeries),
      },
      {
        id: 'revenue',
        label: 'Receita gerada',
        value: formatCurrency(currentRevenue, true),
        delta: growth(currentRevenue, previousRevenue),
        spark: currentRevenueSeries,
      },
    ],
    conversion: { converted: currentConverted, open: currentLeads - currentConverted },
    funnel,
    sources,
  }
}

const TEAM_COLORS = ['#6d8fc4', '#6fae90', '#9a86c6', '#c39a6b', '#c18585', '#86abc0']

export function buildTeamMembers(deals: Deal[]): TeamMember[] {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
  const totals = new Map<string, { revenue: number; deals: number }>()

  for (const deal of deals) {
    if (deal.stage !== 'fechado') continue
    if (parseDate(deal.createdAt).getTime() < monthStart) continue

    const owner = deal.owner.trim() || 'Sem responsável'
    const entry = totals.get(owner) ?? { revenue: 0, deals: 0 }
    entry.revenue += deal.value
    entry.deals += 1
    totals.set(owner, entry)
  }

  return Array.from(totals, ([name, stats], index) => ({
    id: name,
    name,
    role: 'Responsável',
    email: '',
    color: TEAM_COLORS[index % TEAM_COLORS.length],
    revenue: stats.revenue,
    deals: stats.deals,
  })).sort((a, b) => b.revenue - a.revenue)
}
