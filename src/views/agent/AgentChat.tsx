import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from '@/lib/next-router-compat'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  Bot,
  CalendarPlus,
  CheckCheck,
  ChevronRight,
  CircleCheck,
  Ellipsis,
  Paperclip,
  Search,
  Send,
  Smile,
  Sparkles,
  UserRound,
} from 'lucide-react'
import type { AgentTone, ChatMessage, Conversation } from '../../types'
import { useAppData } from '../../contexts/AppDataContext'
import { useToast } from '../../contexts/ToastContext'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { BrandIcon } from '../../components/ui/BrandIcon'
import { Dropdown, DropdownDivider, DropdownItem } from '../../components/ui/Dropdown'
import { EmptyState } from '../../components/ui/EmptyState'
import { Toggle } from '../../components/ui/Toggle'
import { cn } from '../../utils/cn'

interface AgentChatProps {
  initialConversationId?: string | null
}

const quickReplies = [
  'Quero um orçamento para um site novo',
  'Quais serviços vocês oferecem?',
  'Podemos agendar uma reunião?',
]

const channelLabel: Record<Conversation['channel'], string> = {
  whatsapp: 'WhatsApp',
  instagram: 'Instagram',
  site: 'Chat do site',
}

function nowTime() {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

function buildReply(text: string, tone: AgentTone, agentName: string) {
  const term = text.toLowerCase()
  const prefix =
    tone === 'formal'
      ? 'Perfeito.'
      : tone === 'amigavel'
        ? 'Ótimo!'
        : tone === 'direto'
          ? 'Certo.'
          : 'Entendi.'

  if (/(pre[çc]o|valor|quanto|custa|or[çc]amento)/.test(term)) {
    if (tone === 'direto') {
      return 'Os projetos partem de R$ 8.500 e variam conforme escopo e prazo. Para te passar um valor exato, preciso saber: quantas páginas e qual o objetivo principal do site?'
    }
    if (tone === 'formal') {
      return 'Os investimentos variam conforme o escopo. Para enviar uma proposta precisa, poderia me informar o número de páginas e o prazo desejado? Assim evito qualquer estimativa imprecisa.'
    }
    return 'Cada projeto é desenhado sob medida, por isso os valores variam. Para eu te passar uma faixa realista, me conta: qual o objetivo principal do site e o prazo que você tem em mente?'
  }

  if (/(agendar|reuni[ãa]o|hor[áa]rio|marcar|diagn[óo]stico)/.test(term)) {
    return `${prefix} Tenho horários na quinta às 15h e na sexta às 10h com a Ana, nossa especialista. Qual funciona melhor para você? Já envio o convite com o link da reunião.`
  }

  if (/(servi[çc]o|oferecem|fazem|trabalham)/.test(term)) {
    return `Trabalhamos com sites institucionais, e-commerce, identidade visual e projetos de presença digital. ${tone === 'consultivo' ? 'Para eu indicar o caminho certo, qual é o principal desafio que você quer resolver hoje?' : 'Quer que eu te mostre cases parecidos com o seu segmento?'}`
  }

  if (/(site|portf[óo]lio|loja|e-commerce|ecommerce)/.test(term)) {
    return 'Excelente! Já registrei seu interesse em um projeto digital. Para adiantar o diagnóstico: você já tem identidade visual definida e conteúdo pronto para o novo site?'
  }

  if (/(oi|ol[áa]|bom dia|boa tarde|boa noite|tudo bem)/.test(term)) {
    return `${tone === 'amigavel' ? 'Oi! Tudo ótimo por aqui 😊' : 'Olá!'} Sou a ${agentName}, assistente da KingLeads. Para te direcionar ao especialista certo, me conta um pouco do seu projeto e do prazo desejado.`
  }

  return `Anotado! Vou registrar esse ponto no seu atendimento. ${tone === 'consultivo' ? 'Enquanto isso, você já tem uma referência de site ou marca que admira?' : 'Posso te fazer mais uma pergunta para agilizar o diagnóstico?'}`
}

function MessageBubble({ message, agentName }: { message: ChatMessage; agentName: string }) {
  const fromAgent = message.from === 'agent'
  return (
    <motion.div
      initial={{ opacity: 0, y: 7 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className={cn('flex items-end gap-1.5', fromAgent ? 'justify-end' : 'justify-start')}
    >
      {!fromAgent ? (
        <span className="mb-0.5 grid h-6 w-6 flex-none place-items-center rounded-full bg-[color:var(--bg)] text-[color:var(--text-3)] shadow-[var(--shadow-in-sm)]">
          <UserRound size={11} />
        </span>
      ) : null}
      <div
        className={cn(
          'max-w-[78%] px-3 py-2 text-[11.5px] leading-relaxed',
          fromAgent
            ? 'rounded-[12px] rounded-br-[4px] text-white'
            : 'rounded-[12px] rounded-bl-[4px] bg-[color:var(--bg)] text-ink shadow-[var(--shadow-xs)]',
        )}
        style={
          fromAgent
            ? {
                background: 'linear-gradient(145deg, #5b81cc, #4a6cb5)',
                boxShadow: '2px 4px 12px rgba(82,121,199,0.22)',
              }
            : undefined
        }
      >
        {fromAgent ? (
          <span className="mb-1 flex items-center gap-1 text-[8.5px] font-semibold uppercase tracking-[0.08em] text-white/65">
            <Bot size={9} />
            {agentName}
          </span>
        ) : null}
        <p className="whitespace-pre-wrap">{message.text}</p>
        <span
          className={cn(
            'mt-1 flex items-center justify-end gap-1 text-[8px]',
            fromAgent ? 'text-white/60' : 'text-faint',
          )}
        >
          {message.time}
          {fromAgent ? <CheckCheck size={9} /> : null}
        </span>
      </div>
    </motion.div>
  )
}

export function AgentChat({ initialConversationId }: AgentChatProps) {
  const {
    conversations,
    agentSettings,
    markConversationRead,
    appendMessage,
    toggleAgentActive,
  } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [selectedId, setSelectedId] = useState<string>(
    initialConversationId ?? conversations[0]?.id ?? '',
  )
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState('')
  const [typing, setTyping] = useState(false)
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('chat')

  const timers = useRef<number[]>([])
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (initialConversationId) {
      setSelectedId(initialConversationId)
      setMobileView('chat')
    }
  }, [initialConversationId])

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer))
    },
    [],
  )

  const selected = conversations.find((item) => item.id === selectedId) ?? conversations[0]

  useEffect(() => {
    if (!selected) return
    markConversationRead(selected.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [selected?.messages.length, typing, selectedId])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return conversations
    return conversations.filter((conversation) =>
      `${conversation.name} ${conversation.company} ${conversation.lastMessage}`
        .toLowerCase()
        .includes(term),
    )
  }, [conversations, query])

  const selectConversation = (conversation: Conversation) => {
    setSelectedId(conversation.id)
    markConversationRead(conversation.id)
    setTyping(false)
    setMobileView('chat')
  }

  const send = async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || !selected) return

    appendMessage(selected.id, { from: 'contact', text: trimmed, time: nowTime() })
    setDraft('')

    if (!agentSettings.active) {
      toast({
        title: 'Agente pausado',
        description: `Ative ${agentSettings.name} para gerar respostas automáticas.`,
        tone: 'info',
      })
      return
    }

    setTyping(true)
    try {
      const history = [...selected.messages, { id: 'tmp', from: 'contact' as const, text: trimmed, time: nowTime() }]
        .slice(-12)
        .map((m) => ({ role: m.from === 'agent' ? ('assistant' as const) : ('user' as const), content: m.text }))

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent: {
            name: agentSettings.name,
            personality: agentSettings.personality,
            instructions: agentSettings.instructions,
            goal: agentSettings.goal,
            tone: agentSettings.tone,
            ai: agentSettings.ai,
          },
          messages: history,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || 'Falha ao gerar resposta da IA.')

      appendMessage(selected.id, {
        from: 'agent',
        text: String(data.text || '').trim() || buildReply(trimmed, agentSettings.tone, agentSettings.name),
        time: nowTime(),
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao chamar IA.'
      appendMessage(selected.id, {
        from: 'agent',
        text: buildReply(trimmed, agentSettings.tone, agentSettings.name),
        time: nowTime(),
      })
      toast({
        title: 'IA em modo fallback',
        description: message,
        tone: 'info',
      })
    } finally {
      setTyping(false)
    }
  }

  if (!selected) {
    return (
      <div className="card">
        <EmptyState
          icon={<MessagesSquareFallback />}
          title="Nenhuma conversa disponível"
          description="Assim que um novo lead iniciar um atendimento, a conversa aparecerá aqui."
        />
      </div>
    )
  }

  return (
    <div className="card flex h-[calc(100vh-232px)] min-h-[520px] overflow-hidden">
      {/* Conversation list ------------------------------------------- */}
      <aside
        className={cn(
          'w-full flex-none flex-col border-r border-[color:var(--line)] md:flex md:w-[278px]',
          mobileView === 'chat' ? 'hidden' : 'flex',
        )}
      >
        <div className="flex-none border-b border-[color:var(--line)] px-3.5 py-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] font-semibold text-ink">Simulador de conversas</p>
              <p className="mt-0.5 text-[9.5px] text-muted">
                {conversations.filter((item) => item.unread > 0).length} aguardando resposta
              </p>
            </div>
            <Badge tone={agentSettings.active ? 'success' : 'neutral'} dot>
              {agentSettings.active ? 'Online' : 'Pausada'}
            </Badge>
          </div>
          <div className="relative mt-2.5">
            <Search
              size={13}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[color:var(--text-3)]"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar contato…"
              aria-label="Buscar conversa"
              className="field h-8 text-[11px]"
              style={{ paddingLeft: 30 }}
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <p className="px-3 py-8 text-center text-[10.5px] text-muted">
              Nenhuma conversa encontrada.
            </p>
          ) : (
            filtered.map((conversation) => {
              const active = conversation.id === selected.id
              return (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => selectConversation(conversation)}
                  className={cn(
                    'flex w-full items-start gap-2.5 rounded-[9px] px-2.5 py-2.5 text-left transition-all duration-150',
                    active
                      ? 'bg-[color:var(--bg)] shadow-[var(--shadow-in-sm)]'
                      : 'hover:bg-[color:var(--hover)]',
                  )}
                >
                  <span className="relative flex-none">
                    <Avatar name={conversation.name} size={32} />
                    <span className="absolute -bottom-0.5 -right-0.5 grid h-[14px] w-[14px] place-items-center rounded-full border-2 border-[color:var(--bg)] bg-[color:var(--surface-soft)] text-[color:var(--text-2)]">
                      <BrandIcon name={conversation.channel} size={7} />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[11.5px] font-semibold text-ink">
                        {conversation.name}
                      </span>
                      <span className="ml-auto flex-none text-[8.5px] text-faint">
                        {conversation.time}
                      </span>
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5">
                      <span className="truncate text-[9.5px] text-muted">
                        {conversation.lastMessage}
                      </span>
                      {conversation.unread > 0 ? (
                        <span className="ml-auto grid h-[15px] min-w-[15px] flex-none place-items-center rounded-full bg-[color:var(--accent)] px-1 text-[8px] font-bold text-white">
                          {conversation.unread}
                        </span>
                      ) : null}
                    </span>
                  </span>
                </button>
              )
            })
          )}
        </div>

        <div className="flex-none border-t border-[color:var(--line)] px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9.5px] font-medium text-muted">Respostas automáticas</span>
            <Toggle
              checked={agentSettings.active}
              onChange={() => {
                toggleAgentActive()
                toast({
                  title: agentSettings.active ? 'Agente pausado' : 'Agente ativado',
                  description: 'O status vale para todos os canais conectados.',
                  tone: 'info',
                })
              }}
              label="Ativar respostas automáticas"
            />
          </div>
        </div>
      </aside>

      {/* Chat pane ---------------------------------------------------- */}
      <section
        className={cn(
          'min-w-0 flex-1 flex-col',
          mobileView === 'list' ? 'hidden md:flex' : 'flex',
        )}
      >
        <div className="flex flex-none items-center gap-2.5 border-b border-[color:var(--line)] px-3 py-2.5 sm:px-4">
          <button
            type="button"
            onClick={() => setMobileView('list')}
            aria-label="Voltar para conversas"
            className="icon-btn icon-btn-sm icon-btn-ghost md:hidden"
          >
            <ArrowLeft size={16} />
          </button>
          <Avatar name={selected.name} size={32} online />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-[12px] font-semibold text-ink">{selected.name}</p>
              <CircleCheck size={11} className="flex-none text-[color:var(--accent)]" />
            </div>
            <p className="flex items-center gap-1.5 truncate text-[9px] text-muted">
              {selected.company} · {channelLabel[selected.channel]}
              <span className="hidden items-center gap-1 sm:flex">
                <span className="h-1 w-1 rounded-full bg-[color:var(--text-3)]" />
                {agentSettings.name} respondendo
              </span>
            </p>
          </div>
          <Button
            size="sm"
            variant="soft"
            className="hidden sm:inline-flex"
            onClick={() =>
              navigate('/agendamentos?novo=1', { state: { contactName: selected.name } })
            }
          >
            <CalendarPlus size={13} />
            Agendar
          </Button>
          <Dropdown
            triggerLabel="Ações da conversa"
            triggerClassName="icon-btn icon-btn-sm icon-btn-ghost"
            panelClassName="w-[188px]"
            trigger={<Ellipsis size={16} />}
          >
            {(close) => (
              <>
                <DropdownItem
                  icon={<UserRound size={14} />}
                  onClick={() => {
                    close()
                    navigate('/leads')
                  }}
                >
                  Ver ficha do lead
                </DropdownItem>
                <DropdownItem
                  icon={<CalendarPlus size={14} />}
                  onClick={() => {
                    close()
                    navigate('/agendamentos?novo=1')
                  }}
                >
                  Criar agendamento
                </DropdownItem>
                <DropdownDivider />
                <DropdownItem
                  icon={<CheckCheck size={14} />}
                  onClick={() => {
                    close()
                    toast({
                      title: 'Conversa marcada como resolvida',
                      description: `${selected.name} foi encaminhada ao histórico.`,
                      tone: 'success',
                    })
                  }}
                >
                  Marcar como resolvida
                </DropdownItem>
              </>
            )}
          </Dropdown>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-4 sm:px-5">
          <div className="mx-auto mb-4 flex max-w-[560px] items-center justify-center gap-2">
            <span className="h-px flex-1 bg-[color:var(--line)]" />
            <span className="rounded-[5px] bg-[color:var(--surface-soft)] px-2 py-0.5 text-[8.5px] font-medium text-faint">
              Hoje
            </span>
            <span className="h-px flex-1 bg-[color:var(--line)]" />
          </div>

          <div className="mx-auto max-w-[640px] space-y-2.5">
            {selected.messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                agentName={agentSettings.name}
              />
            ))}
            <AnimatePresence>
              {typing ? (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-end justify-end gap-1.5"
                >
                  <div
                    className="flex items-center gap-1 rounded-[12px] rounded-br-[4px] px-3 py-2.5 text-white"
                    style={{ background: 'linear-gradient(145deg, #5b81cc, #4a6cb5)' }}
                  >
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/80 [animation-delay:-0.2s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/80 [animation-delay:-0.1s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/80" />
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
            <div ref={bottomRef} />
          </div>
        </div>

        <div className="flex-none border-t border-[color:var(--line)] px-3 py-2.5 sm:px-4">
          <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
            {quickReplies.map((reply) => (
              <button
                key={reply}
                type="button"
                disabled={typing}
                onClick={() => send(reply)}
                className="flex flex-none items-center gap-1 rounded-[6px] bg-[color:var(--surface-soft)] px-2 py-1 text-[9px] font-medium text-muted shadow-[var(--shadow-xs)] transition-colors hover:text-ink disabled:opacity-50"
              >
                <Sparkles size={9} />
                {reply}
              </button>
            ))}
          </div>
          <div className="flex items-end gap-1.5">
            <button
              type="button"
              onClick={() =>
                toast({
                  title: 'Anexo',
                  description: 'O envio de arquivos estará disponível na versão completa.',
                  tone: 'info',
                })
              }
              aria-label="Anexar arquivo"
              className="icon-btn icon-btn-sm icon-btn-ghost mb-0.5"
            >
              <Paperclip size={15} />
            </button>
            <div className="relative min-w-0 flex-1">
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    send(draft)
                  }
                }}
                placeholder="Escreva como o cliente para simular uma resposta…"
                aria-label="Mensagem do cliente"
                className="field h-9 pr-8 text-[11px]"
              />
              <button
                type="button"
                aria-label="Inserir emoji"
                onClick={() => setDraft((current) => `${current} 😊`)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[color:var(--text-3)] transition-colors hover:text-ink"
              >
                <Smile size={14} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => send(draft)}
              disabled={!draft.trim()}
              aria-label="Enviar mensagem"
              className="mb-0.5 grid h-9 w-9 flex-none place-items-center rounded-[9px] text-white transition-all duration-150 hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                background: 'linear-gradient(145deg, var(--accent-grad-from), var(--accent-grad-to))',
                boxShadow: '2px 4px 10px var(--accent-shadow)',
              }}
            >
              <Send size={14} />
            </button>
          </div>
          <p className="mt-1.5 flex items-center gap-1 text-[8.5px] text-faint">
            <Sparkles size={9} />
            Você está simulando o cliente. A resposta da {agentSettings.name} é gerada com o
            treinamento atual.
          </p>
        </div>
      </section>

      {/* Contact details --------------------------------------------- */}
      <aside className="hidden w-[248px] flex-none flex-col border-l border-[color:var(--line)] xl:flex">
        <div className="border-b border-[color:var(--line)] px-4 py-4 text-center">
          <Avatar name={selected.name} size={52} className="mx-auto" />
          <p className="mt-2.5 text-[12.5px] font-semibold text-ink">{selected.name}</p>
          <p className="text-[9.5px] text-muted">{selected.company}</p>
          <div className="mt-2 flex justify-center">
            <Badge tone="accent" dot>
              Lead qualificado
            </Badge>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3.5">
          <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-faint">
            Dados do atendimento
          </p>
          <div className="mt-2 space-y-2.5">
            {[
              { label: 'Canal', value: channelLabel[selected.channel] },
              { label: 'Interesse', value: 'Site institucional' },
              { label: 'Orçamento', value: 'R$ 12k – 18k' },
              { label: 'Responsável', value: 'Ana Souza' },
            ].map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-2">
                <span className="text-[9.5px] text-muted">{row.label}</span>
                <span className="text-right text-[9.5px] font-semibold text-ink">
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          <div className="my-3.5 h-px w-full bg-[color:var(--line)]" />

          <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-faint">
            Resumo da IA
          </p>
          <div className="mt-2 space-y-2">
            {[
              'Quer elevar a percepção de marca',
              'Site atual desatualizado há 5 anos',
              'Decisão compartilhada com sócio',
            ].map((item) => (
              <div key={item} className="flex items-start gap-1.5">
                <CircleCheck
                  size={11}
                  className="mt-0.5 flex-none text-[color:var(--success-ink)]"
                />
                <p className="text-[9.5px] leading-relaxed text-muted">{item}</p>
              </div>
            ))}
          </div>

          <div className="mt-3.5 rounded-[9px] bg-[color:var(--accent-soft)] px-2.5 py-2">
            <p className="flex items-center gap-1 text-[9px] font-semibold text-[color:var(--accent-ink)]">
              <Sparkles size={10} />
              Próxima melhor ação
            </p>
            <p className="mt-1 text-[9px] leading-relaxed text-muted">
              Confirmar o diagnóstico de quinta às 15h e enviar o cronograma.
            </p>
          </div>
        </div>

        <div className="flex-none border-t border-[color:var(--line)] p-3">
          <Button
            size="sm"
            variant="accent"
            className="w-full"
            onClick={() =>
              navigate('/agendamentos?novo=1', { state: { contactName: selected.name } })
            }
          >
            <CalendarPlus size={13} />
            Agendar diagnóstico
            <ChevronRight size={12} />
          </Button>
        </div>
      </aside>
    </div>
  )
}

function MessagesSquareFallback() {
  return <Bot size={22} />
}
