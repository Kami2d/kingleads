import { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  Clock3,
  Gauge,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Workflow,
} from 'lucide-react'
import type { Tone } from '../../types'
import { useAppData } from '../../contexts/AppDataContext'
import { useToast } from '../../contexts/ToastContext'
import { agentMetrics } from '../../data/referenceData'
import { Panel } from '../../components/ui/Panel'
import { Badge } from '../../components/ui/Badge'
import { Toggle } from '../../components/ui/Toggle'
import { Progress } from '../../components/ui/Progress'
import { BrandIcon } from '../../components/ui/BrandIcon'
import { GlassTooltip } from '../../components/charts/GlassTooltip'
import { formatNumber, formatPercent } from '../../utils/format'
import { relativeTime } from '../../utils/date'
import { cn } from '../../utils/cn'

interface AgentOverviewProps {
  onOpenChat: (conversationId?: string) => void
  onConfigure: () => void
  onOpenAutomations: () => void
}

const chartData = [
  { label: 'Seg', atendimentos: 148, qualificados: 31 },
  { label: 'Ter', atendimentos: 172, qualificados: 38 },
  { label: 'Qua', atendimentos: 164, qualificados: 34 },
  { label: 'Qui', atendimentos: 196, qualificados: 46 },
  { label: 'Sex', atendimentos: 214, qualificados: 52 },
  { label: 'Sáb', atendimentos: 118, qualificados: 24 },
  { label: 'Dom', atendimentos: 92, qualificados: 19 },
]

const channels: Array<{
  id: 'instagram' | 'whatsapp' | 'site'
  label: string
  value: number
  percent: number
  tone: Tone
}> = [
  { id: 'whatsapp', label: 'WhatsApp', value: 512, percent: 52, tone: 'success' as Tone },
  { id: 'instagram', label: 'Instagram', value: 326, percent: 33, tone: 'violet' as Tone },
  { id: 'site', label: 'Site', value: 148, percent: 15, tone: 'accent' as Tone },
]

const automationIcon = {
  reply: Bot,
  followup: MessagesSquare,
  qualify: Target,
  return: Clock3,
  notify: Sparkles,
} as const

const metricCards = [
  {
    label: 'Atendimentos',
    value: formatNumber(agentMetrics.attendances),
    delta: agentMetrics.trends.attendances,
    helper: 'nos últimos 30 dias',
    icon: MessagesSquare,
    tone: 'accent' as Tone,
  },
  {
    label: 'Conversas ativas',
    value: formatNumber(agentMetrics.conversations),
    delta: agentMetrics.trends.conversations,
    helper: 'em todos os canais',
    icon: Users,
    tone: 'violet' as Tone,
  },
  {
    label: 'Leads capturados',
    value: formatNumber(agentMetrics.capturedLeads),
    delta: agentMetrics.trends.capturedLeads,
    helper: 'enviados ao funil',
    icon: Target,
    tone: 'success' as Tone,
  },
  {
    label: 'Taxa de conversão',
    value: formatPercent(agentMetrics.conversionRate),
    delta: agentMetrics.trends.conversionRate,
    helper: 'lead → oportunidade',
    icon: Gauge,
    tone: 'warning' as Tone,
  },
]

export function AgentOverview({
  onOpenChat,
  onConfigure,
  onOpenAutomations,
}: AgentOverviewProps) {
  const { agentSettings, toggleAgentActive, automations, toggleAutomation, conversations } =
    useAppData()
  const { toast } = useToast()

  const totalAutomationRuns = useMemo(
    () => automations.reduce((sum, automation) => sum + automation.runs, 0),
    [automations],
  )

  const activeAutomations = automations.filter((automation) => automation.enabled)
  const recentConversations = conversations.slice(0, 3)

  return (
    <div className="space-y-4">
      {/* Agent hero ---------------------------------------------------- */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="card relative overflow-hidden p-4 sm:p-5"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-[280px] w-[280px] rounded-full opacity-60 blur-2xl"
          style={{
            background:
              'radial-gradient(circle, var(--accent-soft) 0%, transparent 68%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 right-24 h-[220px] w-[220px] rounded-full opacity-50 blur-2xl"
          style={{
            background:
              'radial-gradient(circle, var(--violet-soft) 0%, transparent 70%)',
          }}
        />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-3.5">
            <div className="relative flex-none">
              <span
                className="grid h-[54px] w-[54px] place-items-center rounded-[15px] text-white"
                style={{
                  background: 'linear-gradient(145deg, #6b8fd7 0%, #4a6cb5 100%)',
                  boxShadow:
                    '4px 6px 16px rgba(82,121,199,0.34), inset 0 1px 0 rgba(255,255,255,0.32)',
                }}
              >
                <Bot size={26} strokeWidth={1.8} />
              </span>
              <span
                className={cn(
                  'absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-[2.5px] border-[color:var(--bg)]',
                  agentSettings.active
                    ? 'bg-[color:var(--success)]'
                    : 'bg-[color:var(--text-3)]',
                )}
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-ink">
                  {agentSettings.name}
                </h2>
                <Badge tone={agentSettings.active ? 'success' : 'neutral'} dot>
                  {agentSettings.active ? 'Online agora' : 'Pausada'}
                </Badge>
                <span className="hidden text-[10px] text-faint sm:inline">
                  Agente de IA · {agentSettings.personality}
                </span>
              </div>
              <p className="mt-1 max-w-[720px] text-[11.5px] leading-relaxed text-muted">
                {agentSettings.goal}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] text-muted">
                <span className="flex items-center gap-1.5">
                  <Clock3 size={11} className="text-faint" />
                  Atende das {agentSettings.startHour} às {agentSettings.endHour}
                </span>
                <span className="flex items-center gap-1.5">
                  <Workflow size={11} className="text-faint" />
                  {activeAutomations.length} automações ativas
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck size={11} className="text-faint" />
                  Resposta em até 30s
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {agentSettings.channels.whatsapp ? (
                  <span className="inline-flex items-center gap-1.5 rounded-[7px] bg-[color:var(--surface-soft)] px-2 py-1 text-[9.5px] font-medium text-muted shadow-[var(--shadow-xs)]">
                    <BrandIcon name="whatsapp" size={11} /> WhatsApp
                  </span>
                ) : null}
                {agentSettings.channels.instagram ? (
                  <span className="inline-flex items-center gap-1.5 rounded-[7px] bg-[color:var(--surface-soft)] px-2 py-1 text-[9.5px] font-medium text-muted shadow-[var(--shadow-xs)]">
                    <BrandIcon name="instagram" size={11} /> Instagram
                  </span>
                ) : null}
                {agentSettings.channels.site ? (
                  <span className="inline-flex items-center gap-1.5 rounded-[7px] bg-[color:var(--surface-soft)] px-2 py-1 text-[9.5px] font-medium text-muted shadow-[var(--shadow-xs)]">
                    <BrandIcon name="site" size={11} /> Site
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-end">
            <div className="flex items-center gap-2.5 rounded-[10px] bg-[color:var(--bg)] px-3 py-2 shadow-[var(--shadow-in-sm)]">
              <span className="text-[10px] font-semibold text-muted">
                {agentSettings.active ? 'Atendimento ativo' : 'Atendimento pausado'}
              </span>
              <Toggle
                checked={agentSettings.active}
                onChange={() => {
                  toggleAgentActive()
                  toast({
                    title: agentSettings.active ? 'Agente pausado' : 'Agente ativado',
                    description: agentSettings.active
                      ? 'A Aurora não responderá novas mensagens até ser reativada.'
                      : 'A Aurora voltou a responder em todos os canais.',
                    tone: agentSettings.active ? 'info' : 'success',
                  })
                }}
                label="Ativar ou pausar agente de IA"
              />
            </div>
            <button
              type="button"
              onClick={onConfigure}
              className="text-[10.5px] font-semibold text-[color:var(--accent-ink)] transition-opacity hover:opacity-75"
            >
              Editar treinamento →
            </button>
          </div>
        </div>
      </motion.section>

      {/* Metrics ------------------------------------------------------- */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metricCards.map((metric, index) => {
          const positive = metric.delta >= 0
          return (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="card-flat p-3.5"
            >
              <div className="flex items-start justify-between">
                <span
                  className="grid h-9 w-9 place-items-center rounded-[9px]"
                  style={{
                    color: `var(--${metric.tone}-ink)`,
                    backgroundColor: `var(--${metric.tone}-soft)`,
                  }}
                >
                  <metric.icon size={16} />
                </span>
                <span
                  className={cn(
                    'flex items-center gap-0.5 rounded-[6px] px-1.5 py-0.5 text-[9.5px] font-semibold',
                    positive
                      ? 'text-[color:var(--success-ink)]'
                      : 'text-[color:var(--danger-ink)]',
                  )}
                  style={{
                    backgroundColor: positive ? 'var(--success-soft)' : 'var(--danger-soft)',
                  }}
                >
                  {positive ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                  {formatPercent(Math.abs(metric.delta))}
                </span>
              </div>
              <p className="mt-3 text-[22px] font-semibold leading-none tabular-nums tracking-[-0.03em] text-ink">
                {metric.value}
              </p>
              <p className="mt-1.5 text-[10px] font-medium text-muted">{metric.label}</p>
              <p className="mt-0.5 hidden text-[9px] text-faint sm:block">{metric.helper}</p>
            </motion.div>
          )
        })}
      </div>

      {/* Chart + channels --------------------------------------------- */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title="Atendimentos da semana"
          subtitle="Volume total e leads qualificados pelo agente"
          icon={<Gauge size={15} />}
          action={
            <Badge tone="accent" dot>
              1m 42s de resposta média
            </Badge>
          }
        >
          <div className="mb-3 flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-[10px] text-muted">
              <span
                className="h-[7px] w-[7px] rounded-[2px]"
                style={{ background: 'var(--accent)' }}
              />
              Atendimentos
            </span>
            <span className="flex items-center gap-1.5 text-[10px] text-muted">
              <span
                className="h-[7px] w-[7px] rounded-[2px]"
                style={{ background: 'var(--success)' }}
              />
              Qualificados
            </span>
            <span className="ml-auto hidden text-[9.5px] text-faint sm:block">
              {formatNumber(agentMetrics.attendances)} no total
            </span>
          </div>
          <div className="chart-stage px-1 pb-1 pt-2">
            <div className="h-[232px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="agentAreaAccent" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="agentAreaSuccess" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--success)" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="var(--success)" stopOpacity={0} />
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
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: 'var(--chart-axis)' }}
                    tickLine={false}
                    axisLine={false}
                    width={48}
                    allowDecimals={false}
                  />
                  <Tooltip content={<GlassTooltip />} cursor={{ stroke: 'var(--line-strong)' }} />
                  <Area
                    type="monotone"
                    dataKey="atendimentos"
                    name="Atendimentos"
                    stroke="var(--accent)"
                    strokeWidth={2.4}
                    fill="url(#agentAreaAccent)"
                    dot={false}
                    activeDot={{
                      r: 4,
                      strokeWidth: 2.5,
                      stroke: 'var(--bg)',
                      fill: 'var(--accent)',
                    }}
                    animationDuration={900}
                  />
                  <Area
                    type="monotone"
                    dataKey="qualificados"
                    name="Qualificados"
                    stroke="var(--success)"
                    strokeWidth={2}
                    fill="url(#agentAreaSuccess)"
                    dot={false}
                    activeDot={{
                      r: 3,
                      strokeWidth: 2,
                      stroke: 'var(--bg)',
                      fill: 'var(--success)',
                    }}
                    animationDuration={900}
                    animationBegin={120}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              { label: 'Mensagens trocadas', value: '4.812' },
              { label: 'Tempo economizado', value: '31,4 h' },
              { label: 'Resolução sem humano', value: '78%' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[9px] bg-[color:var(--surface-soft)] px-2.5 py-2 text-center"
              >
                <p className="text-[12.5px] font-semibold tabular-nums text-ink">{item.value}</p>
                <p className="mt-0.5 truncate text-[8.5px] text-faint">{item.label}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          title="Canais de atendimento"
          subtitle="Distribuição das conversas em 30 dias"
          icon={<MessagesSquare size={15} />}
        >
          <div className="space-y-3.5">
            {channels.map((channel, index) => (
              <div key={channel.id}>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[11px] font-medium text-ink">
                    <span
                      className="grid h-6 w-6 place-items-center rounded-[6px]"
                      style={{
                        color: `var(--${channel.tone}-ink)`,
                        backgroundColor: `var(--${channel.tone}-soft)`,
                      }}
                    >
                      <BrandIcon name={channel.id} size={12} />
                    </span>
                    {channel.label}
                  </span>
                  <span className="text-[10px] text-muted">
                    <span className="font-semibold tabular-nums text-ink">{channel.value}</span>{' '}
                    · {channel.percent}%
                  </span>
                </div>
                <Progress
                  value={channel.percent}
                  tone={channel.tone}
                  height={6}
                  delay={index * 0.08}
                />
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-[11px] bg-[color:var(--bg)] p-3.5 shadow-[var(--shadow-in-sm)]">
            <div className="flex items-center gap-3.5">
              <div className="relative grid h-[72px] w-[72px] flex-none place-items-center">
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background:
                      'conic-gradient(var(--success) 0% 78%, var(--donut-track) 78% 100%)',
                    mask: 'radial-gradient(farthest-side, transparent calc(100% - 8px), #000 calc(100% - 7px))',
                    WebkitMask:
                      'radial-gradient(farthest-side, transparent calc(100% - 8px), #000 calc(100% - 7px))',
                  }}
                />
                <div className="text-center">
                  <p className="text-[15px] font-semibold leading-none tabular-nums text-ink">
                    78%
                  </p>
                  <p className="mt-0.5 text-[7.5px] font-semibold uppercase tracking-[0.08em] text-faint">
                    resolvido
                  </p>
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-ink">Resolução automática</p>
                <p className="mt-1 text-[10px] leading-relaxed text-muted">
                  Quase 8 em cada 10 conversas são concluídas sem intervenção do time.
                </p>
                <div className="mt-1.5 flex items-center gap-1 text-[9px] font-medium text-[color:var(--success-ink)]">
                  <ArrowUpRight size={10} />
                  +6,2% vs. mês anterior
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenChat()}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-[9px] border border-dashed border-[color:var(--line-strong)] py-2 text-[10.5px] font-semibold text-muted transition-colors hover:border-[color:var(--accent-border)] hover:text-[color:var(--accent-ink)]"
          >
            <MessagesSquare size={13} />
            Abrir simulador de conversas
          </button>
        </Panel>
      </div>

      {/* Automations + conversations ---------------------------------- */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Panel
          title="Automações em execução"
          subtitle={`${formatNumber(totalAutomationRuns)} execuções desde o início`}
          icon={<Workflow size={15} />}
          action={
            <button
              type="button"
              onClick={onOpenAutomations}
              className="text-[10px] font-semibold text-[color:var(--accent-ink)] transition-opacity hover:opacity-75"
            >
              Gerenciar
            </button>
          }
          bodyClassName="pt-2"
        >
          <div className="divide-y divide-[color:var(--line)]">
            {automations.slice(0, 4).map((automation) => {
              const Icon = automationIcon[automation.icon]
              return (
                <div
                  key={automation.id}
                  className="flex items-center gap-3 py-2.5 first:pt-1 last:pb-0"
                >
                  <span
                    className={cn(
                      'grid h-8 w-8 flex-none place-items-center rounded-[8px]',
                      automation.enabled
                        ? 'bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]'
                        : 'bg-[color:var(--neutral-soft)] text-[color:var(--neutral-ink)]',
                    )}
                  >
                    <Icon size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-semibold text-ink">
                      {automation.name}
                    </p>
                    <p className="truncate text-[9.5px] text-muted">
                      {automation.trigger} · {formatNumber(automation.runs)} execuções
                    </p>
                  </div>
                  <Toggle
                    checked={automation.enabled}
                    onChange={() => {
                      toggleAutomation(automation.id)
                      toast({
                        title: automation.enabled ? 'Automação pausada' : 'Automação ativada',
                        description: automation.name,
                        tone: automation.enabled ? 'info' : 'success',
                      })
                    }}
                    label={`Ativar ${automation.name}`}
                  />
                </div>
              )
            })}
          </div>
        </Panel>

        <Panel
          title="Conversas recentes"
          subtitle="Acompanhe o que a Aurora está resolvendo"
          icon={<MessagesSquare size={15} />}
          action={
            <Badge tone="accent" dot>
              {conversations.filter((item) => item.unread > 0).length} aguardando
            </Badge>
          }
          bodyClassName="pt-2"
        >
          <div className="space-y-1">
            {recentConversations.map((conversation) => (
              <button
                key={conversation.id}
                type="button"
                onClick={() => onOpenChat(conversation.id)}
                className="flex w-full items-start gap-2.5 rounded-[9px] px-2 py-2 text-left transition-colors hover:bg-[color:var(--hover)]"
              >
                <span className="mt-0.5 grid h-7 w-7 flex-none place-items-center rounded-full bg-[color:var(--bg)] text-[color:var(--text-2)] shadow-[var(--shadow-in-sm)]">
                  <BrandIcon name={conversation.channel} size={12} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[11px] font-semibold text-ink">
                      {conversation.name}
                    </span>
                    <span className="ml-auto flex-none text-[8.5px] text-faint">
                      {conversation.time}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-[9.5px] text-muted">
                    {conversation.lastMessage}
                  </span>
                </span>
                {conversation.unread > 0 ? (
                  <span className="mt-1 grid h-[15px] min-w-[15px] flex-none place-items-center rounded-full bg-[color:var(--accent)] px-1 text-[8px] font-bold text-white">
                    {conversation.unread}
                  </span>
                ) : null}
              </button>
            ))}
          </div>

          <div className="mt-3 flex items-start gap-2.5 rounded-[10px] bg-[color:var(--accent-soft)] px-3 py-2.5">
            <Sparkles size={14} className="mt-0.5 flex-none text-[color:var(--accent-ink)]" />
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold text-ink">Sugestão da Aurora</p>
              <p className="mt-0.5 text-[9.5px] leading-relaxed text-muted">
                Ative o lembrete de 48h para reduzir em até 18% os no-shows da semana.
              </p>
              <button
                type="button"
                onClick={onOpenAutomations}
                className="mt-1.5 text-[9.5px] font-semibold text-[color:var(--accent-ink)] hover:opacity-75"
              >
                Revisar automações →
              </button>
            </div>
          </div>
        </Panel>
      </div>

      <p className="pb-1 text-center text-[9.5px] text-faint">
        Estatísticas demonstrativas atualizadas há {relativeTime(new Date(Date.now() - 1000 * 60 * 4))}.
      </p>
    </div>
  )
}
