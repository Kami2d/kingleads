import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BellRing,
  Bot,
  CircleCheck,
  Clock3,
  Filter,
  MessagesSquare,
  Search,
  Sparkles,
  Target,
  Workflow,
  Zap,
} from 'lucide-react'
import type { Automation, Tone } from '../../types'
import { useAppData } from '../../contexts/AppDataContext'
import { useToast } from '../../contexts/ToastContext'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { SearchField } from '../../components/ui/SearchField'
import { Toggle } from '../../components/ui/Toggle'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { formatNumber } from '../../utils/format'

type AutomationFilter = 'todas' | 'ativas' | 'inativas'

const iconMap = {
  reply: Bot,
  followup: MessagesSquare,
  qualify: Target,
  return: Clock3,
  notify: BellRing,
} as const

const toneByIcon: Record<Automation['icon'], Tone> = {
  reply: 'accent',
  followup: 'violet',
  qualify: 'warning',
  return: 'success',
  notify: 'danger',
}

const flowSteps = [
  {
    title: 'Gatilho',
    description: 'Novo lead, mensagem ou horário',
    icon: Zap,
    tone: 'accent' as Tone,
  },
  {
    title: 'Contexto',
    description: 'A Aurora lê histórico e intenção',
    icon: Bot,
    tone: 'violet' as Tone,
  },
  {
    title: 'Ação',
    description: 'Responde, qualifica ou agenda',
    icon: Sparkles,
    tone: 'warning' as Tone,
  },
  {
    title: 'Entrega',
    description: 'Notifica o responsável certo',
    icon: BellRing,
    tone: 'success' as Tone,
  },
]

export function AgentAutomations() {
  const { automations, toggleAutomation } = useAppData()
  const { toast } = useToast()
  const [filter, setFilter] = useState<AutomationFilter>('todas')
  const [query, setQuery] = useState('')

  const activeCount = automations.filter((item) => item.enabled).length
  const totalRuns = automations.reduce((sum, item) => sum + item.runs, 0)
  const savedHours = Math.round((totalRuns * 2.4) / 60)
  const disabled = automations.filter((item) => !item.enabled)

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return automations.filter((automation) => {
      const matchesFilter =
        filter === 'todas' ||
        (filter === 'ativas' && automation.enabled) ||
        (filter === 'inativas' && !automation.enabled)
      const matchesTerm =
        !term ||
        `${automation.name} ${automation.description} ${automation.trigger}`
          .toLowerCase()
          .includes(term)
      return matchesFilter && matchesTerm
    })
  }, [automations, filter, query])

  const toggle = (automation: Automation) => {
    toggleAutomation(automation.id)
    toast({
      title: automation.enabled ? 'Automação pausada' : 'Automação ativada',
      description: automation.enabled
        ? `${automation.name} não será mais executada.`
        : `${automation.name} voltou a rodar automaticamente.`,
      tone: automation.enabled ? 'info' : 'success',
    })
  }

  const enableRecommended = () => {
    disabled.forEach((automation) => toggleAutomation(automation.id))
    toast({
      title: 'Automações recomendadas ativadas',
      description: `${disabled.length} fluxo${disabled.length === 1 ? '' : 's'} entrou${disabled.length === 1 ? '' : 'ram'} em execução.`,
      tone: 'success',
    })
  }

  return (
    <div className="space-y-4">
      {/* Summary ------------------------------------------------------ */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          {
            label: 'Automações ativas',
            value: `${activeCount}/${automations.length}`,
            helper: 'fluxos em execução',
            icon: Workflow,
            tone: 'accent' as Tone,
          },
          {
            label: 'Execuções totais',
            value: formatNumber(totalRuns),
            helper: 'desde o início',
            icon: Zap,
            tone: 'warning' as Tone,
          },
          {
            label: 'Tempo economizado',
            value: `${savedHours} h`,
            helper: 'equivalente ao time',
            icon: Clock3,
            tone: 'success' as Tone,
          },
          {
            label: 'Taxa de sucesso',
            value: '99,4%',
            helper: '3 falhas em 1.267',
            icon: CircleCheck,
            tone: 'violet' as Tone,
          },
        ].map((item, index) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 9 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, delay: index * 0.05 }}
            className="card-flat flex items-center gap-3 p-3.5"
          >
            <span
              className="grid h-9 w-9 flex-none place-items-center rounded-[9px]"
              style={{
                color: `var(--${item.tone}-ink)`,
                backgroundColor: `var(--${item.tone}-soft)`,
              }}
            >
              <item.icon size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-[17px] font-semibold leading-none tabular-nums text-ink">
                {item.value}
              </p>
              <p className="mt-1 truncate text-[9.5px] font-medium text-muted">{item.label}</p>
              <p className="mt-0.5 hidden truncate text-[8.5px] text-faint sm:block">
                {item.helper}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Toolbar ------------------------------------------------------ */}
      <div className="card p-3.5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Buscar automação ou gatilho…"
            className="lg:max-w-[320px]"
          />
          <SegmentedControl
            options={[
              { value: 'todas', label: `Todas (${automations.length})` },
              { value: 'ativas', label: `Ativas (${activeCount})` },
              { value: 'inativas', label: `Inativas (${automations.length - activeCount})` },
            ]}
            value={filter}
            onChange={setFilter}
            ariaLabel="Filtrar automações"
          />
          <div className="flex items-center gap-2 lg:ml-auto">
            <span className="hidden items-center gap-1 text-[9.5px] text-faint sm:flex">
              <Filter size={11} />
              {filtered.length} exibidas
            </span>
            {disabled.length > 0 ? (
              <Button size="sm" variant="soft" onClick={enableRecommended}>
                <Sparkles size={13} />
                Ativar recomendadas
              </Button>
            ) : (
              <Badge tone="success" dot>
                Tudo ativo
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Automation grid ---------------------------------------------- */}
      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Search size={21} />}
            title="Nenhuma automação encontrada"
            description="Ajuste a busca ou selecione outro filtro para ver os fluxos disponíveis."
            action={
              <Button
                size="sm"
                variant="soft"
                onClick={() => {
                  setQuery('')
                  setFilter('todas')
                }}
              >
                Limpar filtros
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filtered.map((automation, index) => {
            const Icon = iconMap[automation.icon]
            const tone = toneByIcon[automation.icon]
            return (
              <motion.article
                key={automation.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: Math.min(index * 0.05, 0.25) }}
                className="card-flat group relative overflow-hidden p-4 transition-shadow duration-200 hover:shadow-[inset_0_1px_0_var(--hairline),var(--shadow-md)]"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="grid h-10 w-10 flex-none place-items-center rounded-[10px]"
                    style={{
                      color: `var(--${tone}-ink)`,
                      backgroundColor: `var(--${tone}-soft)`,
                    }}
                  >
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-[12.5px] font-semibold text-ink">
                        {automation.name}
                      </h3>
                      <Badge tone={automation.enabled ? 'success' : 'neutral'} dot>
                        {automation.enabled ? 'Ativa' : 'Pausada'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                      {automation.description}
                    </p>
                  </div>
                  <Toggle
                    checked={automation.enabled}
                    onChange={() => toggle(automation)}
                    label={`Ativar ${automation.name}`}
                    className="mt-0.5"
                  />
                </div>

                <div className="mt-3 rounded-[8px] bg-[color:var(--bg)] px-2.5 py-2 shadow-[var(--shadow-in-sm)]">
                  <p className="flex items-center gap-1.5 text-[9.5px] text-muted">
                    <Zap size={10} className="flex-none text-[color:var(--warning-ink)]" />
                    <span className="truncate">
                      <span className="font-semibold text-ink">Gatilho:</span>{' '}
                      {automation.trigger}
                    </span>
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[color:var(--line)] pt-2.5">
                  <div className="flex items-center gap-3 text-[9px] text-faint">
                    <span className="flex items-center gap-1">
                      <Zap size={10} />
                      {formatNumber(automation.runs)} execuções
                    </span>
                    <span className="flex items-center gap-1">
                      <CircleCheck size={10} className="text-[color:var(--success-ink)]" />
                      99% sucesso
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      toast({
                        title: 'Teste executado',
                        description: `${automation.name} rodou em modo de demonstração.`,
                        tone: 'info',
                      })
                    }
                    className="flex items-center gap-1 text-[9.5px] font-semibold text-[color:var(--accent-ink)] opacity-80 transition-opacity hover:opacity-100"
                  >
                    Testar
                    <ArrowRight size={11} />
                  </button>
                </div>
              </motion.article>
            )
          })}
        </div>
      )}

      {/* Flow --------------------------------------------------------- */}
      <section className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-[13px] font-semibold text-ink">
              <Workflow size={15} className="text-[color:var(--accent-ink)]" />
              Como as automações funcionam
            </h2>
            <p className="mt-0.5 text-[10.5px] text-muted">
              Cada fluxo é executado em segundos, com registro completo no histórico do lead.
            </p>
          </div>
          <Badge tone="accent">Execução em ~6s</Badge>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {flowSteps.map((step, index) => (
            <div key={step.title} className="relative">
              <div className="rounded-[10px] bg-[color:var(--surface-soft)] p-3">
                <div className="flex items-center gap-2">
                  <span
                    className="grid h-7 w-7 flex-none place-items-center rounded-[7px]"
                    style={{
                      color: `var(--${step.tone}-ink)`,
                      backgroundColor: `var(--${step.tone}-soft)`,
                    }}
                  >
                    <step.icon size={13} />
                  </span>
                  <span className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-faint">
                    0{index + 1}
                  </span>
                </div>
                <p className="mt-2 text-[11px] font-semibold text-ink">{step.title}</p>
                <p className="mt-0.5 text-[9px] leading-snug text-muted">{step.description}</p>
              </div>
              {index < flowSteps.length - 1 ? (
                <span className="absolute -right-[7px] top-1/2 z-10 hidden h-4 w-4 -translate-y-1/2 place-items-center rounded-full bg-[color:var(--bg)] text-[color:var(--text-3)] shadow-[var(--shadow-xs)] lg:grid">
                  <ArrowRight size={9} />
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
