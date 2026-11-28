import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bot, Gauge, MessagesSquare, Plus, Sparkles, Workflow } from 'lucide-react'
import { useAppData } from '../contexts/AppDataContext'
import { useToast } from '../contexts/ToastContext'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Select } from '../components/ui/Field'
import { AgentOverview } from './agent/AgentOverview'
import { AgentTraining } from './agent/AgentTraining'
import { AgentAutomations } from './agent/AgentAutomations'
import { AgentChat } from './agent/AgentChat'
import { cn } from '../utils/cn'

type AgentTab = 'visao' | 'treinamento' | 'automacoes' | 'simulador'

const tabs: Array<{
  id: AgentTab
  label: string
  shortLabel: string
  icon: typeof Bot
}> = [
  { id: 'visao', label: 'Visão geral', shortLabel: 'Visão', icon: Gauge },
  { id: 'treinamento', label: 'Treinamento', shortLabel: 'Treino', icon: Bot },
  { id: 'automacoes', label: 'Automações', shortLabel: 'Fluxos', icon: Workflow },
  { id: 'simulador', label: 'Simulador', shortLabel: 'Chat', icon: MessagesSquare },
]

export function AgentPage() {
  const { agents, selectedAgentId, setSelectedAgentId, addAgent, agentSettings, automations, toggleAgentActive } = useAppData()
  const { toast } = useToast()
  const [tab, setTab] = useState<AgentTab>('visao')
  const [chatTarget, setChatTarget] = useState<string | null>(null)

  const activeAutomations = useMemo(
    () => automations.filter((automation) => automation.enabled).length,
    [automations],
  )

  const openChat = (conversationId?: string) => {
    setChatTarget(conversationId ?? null)
    setTab('simulador')
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Agente de IA"
        subtitle="Treine, acompanhe e automatize o atendimento inteligente do seu negócio."
        actions={
          <>
            <div className="min-w-[180px]">
              <Select
                aria-label="Selecionar agente"
                value={selectedAgentId ?? agentSettings.id}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                options={agents.map((agent) => ({ value: agent.id, label: agent.name }))}
              />
            </div>
            <Button
              variant="soft"
              onClick={() => {
                const agent = addAgent()
                toast({ title: 'Agente criado', description: `${agent.name} foi adicionado.`, tone: 'success' })
              }}
            >
              <Plus size={15} />
              Novo agente
            </Button>
            <Badge tone={agentSettings.active ? 'success' : 'neutral'} dot>
              {agentSettings.active ? `${agentSettings.name} online` : `${agentSettings.name} pausada`}
            </Badge>
            <Button variant="accent" onClick={() => openChat()}>
              <Sparkles size={15} />
              Testar agente
            </Button>
          </>
        }
      />

      <div className="card flex flex-col gap-2 p-1.5 sm:flex-row sm:items-center">
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto" role="tablist" aria-label="Seções do agente de IA">
          {tabs.map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  'relative flex h-[34px] flex-none items-center gap-1.5 rounded-[8px] px-3 text-[11.5px] font-semibold transition-colors duration-150',
                  active
                    ? 'text-ink'
                    : 'text-muted hover:bg-[color:var(--hover)] hover:text-ink',
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="agent-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-[8px] bg-[color:var(--surface-grad)] shadow-[inset_0_1px_0_var(--hairline),var(--shadow-sm)]"
                  />
                ) : null}
                <item.icon size={13} className="relative z-10" />
                <span className="relative z-10 hidden sm:inline">{item.label}</span>
                <span className="relative z-10 sm:hidden">{item.shortLabel}</span>
                {item.id === 'automacoes' ? (
                  <span
                    className={cn(
                      'relative z-10 grid h-[16px] min-w-[16px] place-items-center rounded-full px-1 text-[8px] font-bold',
                      active
                        ? 'bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]'
                        : 'bg-[color:var(--surface-soft)] text-faint',
                    )}
                  >
                    {activeAutomations}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
        <div className="hidden items-center gap-2 px-2 sm:ml-auto sm:flex">
          <span className="text-[9px] text-faint">
            {agentSettings.name} · {agentSettings.personality}
          </span>
          <span className="h-1 w-1 rounded-full bg-[color:var(--text-3)]" />
          <span className="text-[9px] font-medium text-muted">
            {activeAutomations} automações ativas
          </span>
        </div>
      </div>

      {!agentSettings.active && tab !== 'simulador' ? (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center gap-2.5 rounded-[10px] bg-[color:var(--warning-soft)] px-3.5 py-2.5"
        >
          <Bot size={14} className="flex-none text-[color:var(--warning-ink)]" />
          <p className="min-w-0 flex-1 text-[10.5px] text-muted">
            <span className="font-semibold text-ink">{agentSettings.name} está pausada.</span> Nenhuma
            mensagem será respondida automaticamente nos canais conectados.
          </p>
          <Button
            size="sm"
            variant="soft"
            onClick={() => {
              toggleAgentActive()
              toast({
                title: `${agentSettings.name} reativada`,
                description: 'O atendimento automático voltou a funcionar.',
                tone: 'success',
              })
            }}
          >
            Reativar agora
          </Button>
        </motion.div>
      ) : null}

      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {tab === 'visao' ? (
            <AgentOverview
              onOpenChat={openChat}
              onConfigure={() => setTab('treinamento')}
              onOpenAutomations={() => setTab('automacoes')}
            />
          ) : null}
          {tab === 'treinamento' ? <AgentTraining onTest={() => openChat()} /> : null}
          {tab === 'automacoes' ? <AgentAutomations /> : null}
          {tab === 'simulador' ? <AgentChat initialConversationId={chatTarget} /> : null}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
