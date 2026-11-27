import { useMemo, useState } from 'react'
import { useNavigate } from '@/lib/next-router-compat'
import {
  BadgeCheck,
  Download,
  Percent,
  Sparkles,
  Target,
  Users,
  Wallet,
} from 'lucide-react'
import type { PeriodKey } from '../types'
import { PERIOD_OPTIONS } from '../data/catalog'
import { buildDashboardData, buildTeamMembers } from '../lib/dashboard-data'
import { useAppData } from '../contexts/AppDataContext'
import { useMountedLoading } from '../hooks/useMountedLoading'
import { useToast } from '../contexts/ToastContext'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Panel } from '../components/ui/Panel'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { Skeleton } from '../components/ui/Skeleton'
import { Badge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'
import { Input } from '../components/ui/Field'
import { KpiCard } from '../components/dashboard/KpiCard'
import { ActivityFeed } from '../components/dashboard/ActivityFeed'
import { UpcomingAppointments } from '../components/dashboard/UpcomingAppointments'
import { TeamPerformance } from '../components/dashboard/TeamPerformance'
import { AcquisitionChart } from '../components/charts/AcquisitionChart'
import { ConversionDonut } from '../components/charts/ConversionDonut'
import { FunnelChart } from '../components/charts/FunnelChart'
import { SourcesChart } from '../components/charts/SourcesChart'
import { formatDelta, formatNumber, formatPercent } from '../utils/format'
import { addDays, formatLongDate, formatShortDate, toDateInput } from '../utils/date'

const KPI_ICONS: Record<string, { icon: typeof Users; color: string }> = {
  leads: { icon: Users, color: 'var(--accent)' },
  converted: { icon: BadgeCheck, color: 'var(--success)' },
  conversion: { icon: Percent, color: 'var(--warning)' },
  revenue: { icon: Wallet, color: 'var(--violet-ink)' },
}

const PERIOD_LABEL: Record<PeriodKey, string> = {
  hoje: 'Hoje',
  '7d': 'Últimos 7 dias',
  '30d': 'Últimos 30 dias',
  '90d': 'Últimos 90 dias',
  personalizado: 'Período personalizado',
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex min-h-[220px] items-center justify-center rounded-[10px] bg-[color:var(--surface-soft)] px-4 text-center">
      <p className="text-[11px] text-muted">{message}</p>
    </div>
  )
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { activities, appointments, leads, deals, charges } = useAppData()
  const loading = useMountedLoading(760)
  const [period, setPeriod] = useState<PeriodKey>('30d')
  const [rangeOpen, setRangeOpen] = useState(false)
  const [rangeStart, setRangeStart] = useState(toDateInput(addDays(new Date(), -29)))
  const [rangeEnd, setRangeEnd] = useState(toDateInput(new Date()))

  const data = useMemo(
    () => buildDashboardData({ leads, deals, charges, period, rangeStart, rangeEnd }),
    [leads, deals, charges, period, rangeStart, rangeEnd],
  )
  const members = useMemo(() => buildTeamMembers(deals), [deals])
  const currentTotal = useMemo(
    () => data.current.reduce((sum, value) => sum + value, 0),
    [data.current],
  )
  const previousTotal = useMemo(
    () => data.previous.reduce((sum, value) => sum + value, 0),
    [data.previous],
  )
  const growth = previousTotal > 0 ? ((currentTotal - previousTotal) / previousTotal) * 100 : 0
  const dailyAverage = currentTotal / Math.max(1, data.current.length)

  const periodDescription =
    period === 'personalizado'
      ? `${formatShortDate(rangeStart)} — ${formatShortDate(rangeEnd)}`
      : PERIOD_LABEL[period]

  const onPeriodChange = (value: PeriodKey) => {
    setPeriod(value)
    if (value === 'personalizado') setRangeOpen(true)
  }

  const applyRange = () => {
    if (new Date(rangeStart).getTime() > new Date(rangeEnd).getTime()) {
      toast({
        title: 'Período inválido',
        description: 'A data inicial precisa ser anterior à data final.',
        tone: 'error',
      })
      return
    }
    setRangeOpen(false)
    setPeriod('personalizado')
    toast({
      title: 'Período atualizado',
      description: `${formatShortDate(rangeStart)} a ${formatShortDate(rangeEnd)}`,
      tone: 'info',
    })
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        subtitle={`Visão geral da operação · ${formatLongDate(new Date())}`}
        actions={
          <>
            <SegmentedControl
              options={PERIOD_OPTIONS.map((option) => ({
                value: option.value as PeriodKey,
                label: option.label,
              }))}
              value={period}
              onChange={onPeriodChange}
              ariaLabel="Período do dashboard"
              className="hidden md:inline-flex"
            />
            <SegmentedControl
              options={PERIOD_OPTIONS.filter((option) =>
                ['7d', '30d', '90d'].includes(option.value),
              ).map((option) => ({
                value: option.value as PeriodKey,
                label: option.label.replace(' dias', 'd'),
              }))}
              value={period === 'hoje' || period === 'personalizado' ? '30d' : period}
              onChange={onPeriodChange}
              ariaLabel="Período do dashboard"
              className="md:hidden"
            />
            <Button
              variant="soft"
              size="md"
              onClick={() =>
                toast({
                  title: 'Relatório gerado',
                  description: 'O resumo do período está pronto para download.',
                  tone: 'success',
                })
              }
            >
              <Download size={15} />
              <span className="hidden sm:inline">Relatório</span>
            </Button>
          </>
        }
      />

      <div className="card-flat flex flex-col items-start gap-3 px-4 py-3 sm:flex-row sm:items-center">
        <span className="grid h-9 w-9 flex-none place-items-center rounded-[9px] bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]">
          <Sparkles size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11.5px] font-semibold text-ink">Insight da Aurora</p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
            {leads.length === 0
              ? 'Nenhum lead cadastrado ainda. Crie o primeiro lead para acompanhar a operação.'
              : `${leads.filter((lead) => lead.status === 'qualificado').length} leads qualificados aguardam follow-up e o pipeline tem ${formatNumber(leads.filter((lead) => lead.status === 'em_negociacao').length)} negociações em aberto. Priorize os contatos com maior valor potencial.`}
          </p>
        </div>
        <Button variant="soft" size="sm" onClick={() => navigate('/leads')}>
          Ver leads
        </Button>
      </div>

      {loading ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="card p-4 sm:p-[18px]">
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-2.5">
                    <Skeleton className="h-2.5 w-24" />
                    <Skeleton className="h-6 w-28" />
                  </div>
                  <Skeleton className="h-9 w-9 rounded-[10px]" />
                </div>
                <Skeleton className="mt-4 h-3 w-32" />
                <Skeleton className="mt-3 h-10 w-full" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="card h-[390px] p-5 xl:col-span-8">
              <Skeleton className="h-3 w-40" />
              <Skeleton className="mt-3 h-2.5 w-24" />
              <Skeleton className="mt-6 h-[270px] w-full" />
            </div>
            <div className="card h-[390px] p-5 xl:col-span-4">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="mx-auto mt-10 h-40 w-40 rounded-full" />
              <Skeleton className="mt-8 h-12 w-full" />
            </div>
            <div className="card h-[300px] p-5 xl:col-span-4">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="mt-5 h-52 w-full" />
            </div>
            <div className="card h-[300px] p-5 xl:col-span-4">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="mt-5 h-52 w-full" />
            </div>
            <div className="card h-[300px] p-5 xl:col-span-4">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="mt-5 h-52 w-full" />
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {data.kpis.map((kpi, index) => {
              const config = KPI_ICONS[kpi.id] ?? KPI_ICONS.leads
              const Icon = config.icon
              return (
                <KpiCard
                  key={`${period}-${kpi.id}`}
                  kpi={kpi}
                  icon={<Icon size={17} />}
                  color={config.color}
                  index={index}
                />
              )
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <Panel
              className="xl:col-span-8"
              title="Aquisição de leads"
              subtitle={`${periodDescription} · comparado ao período anterior`}
              action={
                <div className="chart-legend hidden sm:flex">
                  <span className="flex items-center gap-1.5">
                    <span className="legend-dot" style={{ background: 'var(--accent)' }} />
                    Atual
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="legend-dot" style={{ background: 'var(--text-3)' }} />
                    Anterior
                  </span>
                </div>
              }
            >
              <div className="mb-3 flex flex-wrap items-end gap-x-6 gap-y-2">
                <div>
                  <p className="text-[22px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-ink">
                    {formatNumber(currentTotal)}
                  </p>
                  <p className="mt-1 text-[10px] text-muted">leads no período</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={growth >= 0 ? 'success' : 'danger'}>
                    {formatDelta(growth)}
                  </Badge>
                  <span className="text-[10px] text-faint">
                    vs. {formatNumber(previousTotal)}
                  </span>
                </div>
                <div className="ml-auto hidden text-right sm:block">
                  <p className="text-[11.5px] font-semibold tabular-nums text-ink">
                    {formatNumber(Math.round(dailyAverage))} / dia
                  </p>
                  <p className="text-[9.5px] text-faint">média do período</p>
                </div>
              </div>
              {currentTotal > 0 ? (
                <AcquisitionChart
                  labels={data.labels}
                  current={data.current}
                  previous={data.previous}
                />
              ) : (
                <EmptyChart message="Nenhum lead criado neste período." />
              )}
            </Panel>

            <Panel
              className="xl:col-span-4"
              title="Conversão"
              subtitle="Taxa de fechamento do período"
              icon={<Target size={15} />}
            >
              {currentTotal > 0 ? (
                <>
                  <ConversionDonut
                    converted={data.conversion.converted}
                    open={data.conversion.open}
                  />
                  <div className="mt-3 rounded-[9px] bg-[color:var(--surface-soft)] px-3 py-2.5 text-center">
                    <p className="text-[10px] leading-relaxed text-muted">
                      <span className="font-semibold text-[color:var(--success-ink)]">
                        {formatPercent(
                          (data.conversion.converted /
                            Math.max(1, data.conversion.converted + data.conversion.open)) *
                            100,
                        )}
                      </span>{' '}
                      dos leads do período avançaram para cliente.
                    </p>
                  </div>
                </>
              ) : (
                <EmptyChart message="Nenhum lead para calcular a conversão." />
              )}
            </Panel>

            <Panel
              className="xl:col-span-4"
              title="Funil de vendas"
              subtitle="Da entrada ao fechamento"
              icon={<Target size={15} />}
            >
              {data.funnel[0]?.value ? (
                <FunnelChart stages={data.funnel} />
              ) : (
                <EmptyChart message="Nenhuma oportunidade criada neste período." />
              )}
            </Panel>

            <Panel
              className="xl:col-span-4"
              title="Origem dos leads"
              subtitle="Canais de aquisição"
              icon={<Users size={15} />}
            >
              {currentTotal > 0 ? (
                <>
                  <SourcesChart sources={data.sources} />
                  <div className="mt-3 flex items-center justify-between border-t border-[color:var(--line)] pt-3">
                    <span className="text-[10px] text-muted">Total no período</span>
                    <span className="text-[11.5px] font-semibold tabular-nums text-ink">
                      {formatNumber(data.sources.reduce((sum, item) => sum + item.value, 0))}
                    </span>
                  </div>
                </>
              ) : (
                <EmptyChart message="Nenhuma origem registrada neste período." />
              )}
            </Panel>

            <Panel
              className="xl:col-span-4"
              title="Atividades recentes"
              subtitle="Movimentações do workspace"
              icon={<Sparkles size={15} />}
              action={
                <span
                  className="badge gap-1.5"
                  style={{
                    color: 'var(--success-ink)',
                    backgroundColor: 'var(--success-soft)',
                  }}
                >
                  <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-[color:var(--success)]" />
                  ao vivo
                </span>
              }
            >
              <ActivityFeed activities={activities} />
            </Panel>

            <Panel
              className="xl:col-span-7"
              title="Próximos compromissos"
              subtitle="Agenda dos próximos dias"
              icon={<Target size={15} />}
              action={
                <Button variant="ghost" size="sm" onClick={() => navigate('/agendamentos')}>
                  Abrir agenda
                </Button>
              }
            >
              <UpcomingAppointments appointments={appointments} />
            </Panel>

            <Panel
              className="xl:col-span-5"
              title="Performance da equipe"
              subtitle="Receita e metas do mês"
              icon={<BadgeCheck size={15} />}
            >
              <TeamPerformance members={members} />
            </Panel>
          </div>
        </>
      )}

      <Modal
        open={rangeOpen}
        onClose={() => setRangeOpen(false)}
        title="Período personalizado"
        description="Escolha o intervalo de datas para analisar a operação."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRangeOpen(false)}>
              Cancelar
            </Button>
            <Button variant="accent" onClick={applyRange}>
              Aplicar período
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            type="date"
            label="Data inicial"
            value={rangeStart}
            max={rangeEnd}
            onChange={(event) => setRangeStart(event.target.value)}
          />
          <Input
            type="date"
            label="Data final"
            value={rangeEnd}
            min={rangeStart}
            onChange={(event) => setRangeEnd(event.target.value)}
          />
        </div>
        <p className="mt-3 text-[10.5px] leading-relaxed text-muted">
          O comparativo exibirá automaticamente o período anterior equivalente.
        </p>
      </Modal>
    </div>
  )
}
