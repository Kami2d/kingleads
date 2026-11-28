import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  BadgeCheck,
  Bot,
  CircleCheck,
  Clock3,
  Copy,
  Info,
  KeyRound,
  Plug,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import type { AgentSettings, AgentTone } from '../../types'
import { AGENT_TONE_OPTIONS } from '../../data/catalog'
import { createDefaultAgent } from '../../data/referenceData'
import { useAppData } from '../../contexts/AppDataContext'
import { isSupabaseConfigured } from '../../lib/supabase'
import { useToast } from '../../contexts/ToastContext'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { Toggle } from '../../components/ui/Toggle'
import { Progress } from '../../components/ui/Progress'
import { BrandIcon } from '../../components/ui/BrandIcon'
import { cn } from '../../utils/cn'

interface AgentTrainingProps {
  onTest: () => void
}

const tones = AGENT_TONE_OPTIONS

const channelRows = [
  {
    id: 'whatsapp' as const,
    label: 'WhatsApp Business',
    description: 'Respostas automáticas e qualificação em tempo real.',
    tone: 'success',
  },
  {
    id: 'instagram' as const,
    label: 'Instagram Direct',
    description: 'Atende interessados que chegam pelas redes sociais.',
    tone: 'violet',
  },
  {
    id: 'site' as const,
    label: 'Chat do site',
    description: 'Converte visitantes em leads enquanto navegam.',
    tone: 'accent',
  },
]

const aiProviderOptions = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'gemini', label: 'Google Gemini' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'groq', label: 'Groq' },
  { value: 'openrouter', label: 'OpenRouter' },
  { value: 'custom', label: 'API compatível (custom)' },
]

const defaultModelByProvider: Record<string, string> = {
  openai: 'gpt-4.1-mini',
  gemini: 'gemini-2.5-flash',
  anthropic: 'claude-sonnet-4-5',
  groq: 'llama-3.3-70b-versatile',
  openrouter: 'openai/gpt-4.1-mini',
  custom: '',
}

const whatsappProviderOptions = [
  { value: 'none', label: 'Não conectado' },
  { value: 'meta_whatsapp', label: 'Meta WhatsApp Cloud API' },
  { value: 'evolution', label: 'Evolution API' },
  { value: 'zapi', label: 'Z-API' },
  { value: 'webhook', label: 'Webhook genérico' },
]

const whatsappTutorials: Record<string, { title: string; steps: string[]; env?: string[] }> = {
  meta_whatsapp: {
    title: 'Meta WhatsApp Cloud API (oficial)',
    steps: [
      'Crie um app em developers.facebook.com e adicione o produto WhatsApp.',
      'No WhatsApp Manager, conecte/valide um número de teste ou número comercial.',
      'Copie o Phone Number ID e o WhatsApp Business Account ID e preencha aqui.',
      'Defina um token de verificação e configure o webhook na Meta apontando para a URL deste agente.',
      'No webhook da Meta, assine o campo messages. A verificação GET usa o token de verificação.',
      'Configure no servidor (Vercel/env): META_WHATSAPP_TOKEN (token de acesso) e WHATSAPP_VERIFY_TOKEN/META_VERIFY_TOKEN.',
      'Implemente/envie respostas pelo endpoint da Cloud API: POST https://graph.facebook.com/v20.0/{PHONE_NUMBER_ID}/messages.',
    ],
    env: ['META_WHATSAPP_TOKEN', 'WHATSAPP_VERIFY_TOKEN'],
  },
  evolution: {
    title: 'Evolution API',
    steps: [
      'Instale/hospede a Evolution API ou use um provedor que forneça a instância.',
      'Crie uma instância e conecte o WhatsApp pelo QR Code no painel da Evolution.',
      'Preencha aqui a Base URL e o nome da Instância.',
      'Configure o webhook da instância para a URL deste agente (eventos de mensagens recebidas).',
      'Guarde a API key da Evolution no servidor (env EVOLUTION_API_KEY) e não no frontend.',
      'Para enviar mensagens, o backend chama a Evolution (ex.: POST /message/sendText/{instance}) com a API key.',
    ],
    env: ['EVOLUTION_API_KEY', 'EVOLUTION_BASE_URL'],
  },
  zapi: {
    title: 'Z-API',
    steps: [
      'Crie sua conta/instância no painel da Z-API e conecte o WhatsApp pelo QR Code.',
      'Copie o Instance ID e o Client Token e preencha aqui.',
      'Configure o webhook de mensagens recebidas no painel da Z-API para a URL deste agente.',
      'Guarde tokens sensíveis no servidor (env ZAPI_TOKEN e ZAPI_CLIENT_TOKEN).',
      'Para enviar mensagens, o backend chama a API da Z-API usando os tokens do servidor.',
    ],
    env: ['ZAPI_TOKEN', 'ZAPI_CLIENT_TOKEN'],
  },
  webhook: {
    title: 'Webhook genérico / Chatbot externo',
    steps: [
      'Use este modo para conectar um chatbot/plataforma externa que consiga chamar webhooks.',
      'Aponte o webhook de entrada da plataforma para a URL deste agente.',
      'Configure o token de verificação, se a plataforma suportar.',
      'No backend, adapte /api/webhooks/whatsapp/[agentId] para validar assinatura, mapear payload e responder.',
      'Para resposta automática, chame /api/ai/chat com o contexto do agente e envie a resposta pela API da plataforma.',
    ],
    env: ['WHATSAPP_VERIFY_TOKEN'],
  },
}

function greetingFor(tone: AgentTone, name: string) {
  if (tone === 'formal') {
    return `Olá! Sou ${name}, assistente virtual da KingLeads. Como posso contribuir com o seu projeto hoje?`
  }
  if (tone === 'amigavel') {
    return `Oi! Tudo bem? Eu sou a ${name}, assistente da KingLeads. Que bom ter você por aqui! Me conta, o que você está buscando?`
  }
  if (tone === 'direto') {
    return `Olá! Sou ${name}. Para eu te direcionar ao especialista certo: qual é o seu objetivo e o prazo desejado?`
  }
  return `Olá! Sou a ${name}, assistente da KingLeads. Antes de falar de valores, posso entender um pouco do seu momento e do que você precisa?`
}

export function AgentTraining({ onTest }: AgentTrainingProps) {
  const { agentSettings, updateAgentSettings } = useAppData()
  const { toast } = useToast()
  const [form, setForm] = useState<AgentSettings>(agentSettings)
  const [errors, setErrors] = useState<{ name?: string; instructions?: string }>({})
  const [testingAi, setTestingAi] = useState(false)
  const [loadingModels, setLoadingModels] = useState(false)
  const [testingModels, setTestingModels] = useState(false)
  const [models, setModels] = useState<Array<{ id: string; free?: boolean; note?: string }>>([])
  const [modelStatus, setModelStatus] = useState<Record<string, 'idle' | 'testing' | 'ok' | 'error'>>({})

  useEffect(() => {
    setForm(agentSettings)
    setErrors({})
    setModels([])
    setModelStatus({})
  }, [agentSettings.id])

  const dirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(agentSettings),
    [form, agentSettings],
  )

  const patch = <K extends keyof AgentSettings>(key: K, value: AgentSettings[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const quality = useMemo(() => {
    let score = 30
    if (form.name.trim()) score += 10
    if (form.personality.trim().length > 8) score += 12
    if (form.goal.trim().length > 20) score += 14
    if (form.instructions.trim().length > 80) score += 22
    if (form.startHour && form.endHour) score += 6
    if (Object.values(form.channels).some(Boolean)) score += 6
    return Math.min(100, score)
  }, [form])

  const save = () => {
    const nextErrors: typeof errors = {}
    if (!form.name.trim()) nextErrors.name = 'Dê um nome para o seu agente.'
    if (form.instructions.trim().length < 20)
      nextErrors.instructions = 'Descreva as instruções com pelo menos 20 caracteres.'
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }
    updateAgentSettings({
      ...form,
      name: form.name.trim(),
      personality: form.personality.trim(),
      goal: form.goal.trim(),
      instructions: form.instructions.trim(),
    })
    toast({
      title: isSupabaseConfigured ? 'Configuração salva' : 'Configuração salva localmente',
      description: isSupabaseConfigured
        ? `${form.name || 'Agente'} foi atualizado. Se aparecer erro de sincronização, execute a migration 000_full_setup.sql no Supabase.`
        : 'Supabase não configurado: as alterações não persistem após recarregar a página.',
      tone: isSupabaseConfigured ? 'success' : 'info',
    })
  }

  const restore = () => {
    const defaults = createDefaultAgent({ id: form.id, name: form.name || 'Aurora' })
    setForm({ ...defaults, id: form.id, createdAt: form.createdAt })
    setErrors({})
    toast({
      title: 'Configuração padrão restaurada',
      description: 'Revise as alterações e salve para aplicar.',
      tone: 'info',
    })
  }

  const testAi = async () => {
    setTestingAi(true)
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent: {
            name: form.name,
            personality: form.personality,
            instructions: form.instructions,
            goal: form.goal,
            tone: form.tone,
            ai: form.ai,
          },
          messages: [{ role: 'user', content: 'Responda apenas com: OK' }],
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || 'Falha ao testar IA.')
      toast({
        title: 'IA conectada',
        description: String(data.text || 'Resposta recebida com sucesso.').slice(0, 120),
        tone: 'success',
      })
    } catch (err) {
      toast({
        title: 'Falha no teste da IA',
        description: err instanceof Error ? err.message : 'Erro desconhecido.',
        tone: 'error',
      })
    } finally {
      setTestingAi(false)
    }
  }

  const testModels = async (list: Array<{ id: string; free?: boolean; note?: string }>) => {
    const targets = list.slice(0, 12)
    if (targets.length === 0) return
    setTestingModels(true)
    setModelStatus(Object.fromEntries(targets.map((m) => [m.id, 'testing'])))
    for (const model of targets) {
      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            agent: {
              name: form.name,
              personality: form.personality,
              instructions: 'Responda curto.',
              goal: form.goal,
              tone: form.tone,
              ai: { ...form.ai, model: model.id, maxTokens: 8 },
            },
            messages: [{ role: 'user', content: 'Responda apenas: OK' }],
          }),
        })
        setModelStatus((prev) => ({ ...prev, [model.id]: res.ok ? 'ok' : 'error' }))
      } catch {
        setModelStatus((prev) => ({ ...prev, [model.id]: 'error' }))
      }
    }
    setTestingModels(false)
  }

  const loadModels = async () => {
    setLoadingModels(true)
    try {
      const res = await fetch('/api/ai/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: form.ai.provider, apiKey: form.ai.apiKey || '' }),
      })
      const data = await res.json().catch(() => ({}))
      const raw = Array.isArray(data?.models) ? data.models : []
      const list = raw
        .map((m: any) => (typeof m === 'string' ? { id: m } : { id: String(m?.id || ''), free: Boolean(m?.free), note: m?.note ? String(m.note) : undefined }))
        .filter((m: any) => m.id)
      const hasCurrent = form.ai.model && list.some((m: any) => m.id === form.ai.model)
      const merged = form.ai.model && !hasCurrent ? [{ id: form.ai.model }, ...list] : list
      setModels(merged)
      if (merged.length > 0 && !merged.some((m: any) => m.id === form.ai.model)) {
        patch('ai', { ...form.ai, model: merged[0].id })
      }
      if (data?.error) {
        toast({ title: 'Modelos carregados com aviso', description: String(data.error), tone: 'info' })
      } else {
        toast({ title: 'Modelos atualizados', description: `${list.length} modelo(s) disponível(is).`, tone: 'success' })
      }
      void testModels(merged)
    } catch (err) {
      toast({ title: 'Falha ao buscar modelos', description: err instanceof Error ? err.message : 'Erro desconhecido.', tone: 'error' })
    } finally {
      setLoadingModels(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.5fr_1fr]">
      {/* Form --------------------------------------------------------- */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="card p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-ink">
              Identidade & treinamento
            </h2>
            <p className="mt-0.5 text-[11px] text-muted">
              Defina como a Aurora se apresenta, pensa e conduz cada conversa.
            </p>
          </div>
          {dirty ? (
            <Badge tone="warning" dot>
              Alterações não salvas
            </Badge>
          ) : (
            <Badge tone="success" dot>
              Tudo sincronizado
            </Badge>
          )}
        </div>

        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Nome do agente"
              required
              value={form.name}
              onChange={(event) => patch('name', event.target.value)}
              error={errors.name}
              placeholder="Ex.: Aurora"
              maxLength={28}
            />
            <Input
              label="Personalidade"
              value={form.personality}
              onChange={(event) => patch('personality', event.target.value)}
              placeholder="Ex.: Consultora atenciosa e proativa"
              hint="Um resumo curto que aparece no painel."
              maxLength={64}
            />
          </div>

          <div>
            <span className="field-label">Tom de voz</span>
            <div className="grid grid-cols-2 gap-2">
              {tones.map((tone) => {
                const active = form.tone === tone.value
                return (
                  <button
                    key={tone.value}
                    type="button"
                    onClick={() => patch('tone', tone.value)}
                    aria-pressed={active}
                    className={cn(
                      'rounded-[10px] border px-3 py-2.5 text-left transition-all duration-200',
                      active
                        ? 'border-[color:var(--accent-border)] bg-[color:var(--accent-soft)] shadow-[var(--shadow-xs)]'
                        : 'border-transparent bg-[color:var(--surface-soft)] hover:border-[color:var(--line-strong)]',
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'text-[11.5px] font-semibold',
                          active ? 'text-[color:var(--accent-ink)]' : 'text-ink',
                        )}
                      >
                        {tone.label}
                      </span>
                      <span
                        className={cn(
                          'grid h-3.5 w-3.5 place-items-center rounded-full border',
                          active
                            ? 'border-[color:var(--accent)] bg-[color:var(--accent)] text-white'
                            : 'border-[color:var(--line-strong)] text-transparent',
                        )}
                      >
                        <CircleCheck size={9} strokeWidth={3} />
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[9.5px] leading-snug text-muted">
                      {tone.description}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <Textarea
            label="Objetivo do agente"
            value={form.goal}
            onChange={(event) => patch('goal', event.target.value)}
            rows={2}
            hint="O que a Aurora deve alcançar ao final de cada atendimento."
          />

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="field-label mb-0">Instruções de comportamento</span>
              <span className="text-[9.5px] tabular-nums text-faint">
                {form.instructions.length}/600
              </span>
            </div>
            <Textarea
              value={form.instructions}
              onChange={(event) => patch('instructions', event.target.value.slice(0, 600))}
              rows={5}
              error={errors.instructions}
              placeholder="Descreva como o agente deve cumprimentar, quais perguntas fazer e o que evitar…"
              className={errors.instructions ? 'border-[color:var(--danger)]' : undefined}
            />
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {[
                'Cumprimente pelo nome',
                'Entenda a dor antes do preço',
                'Nunca prometa prazos',
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() =>
                    patch(
                      'instructions',
                      `${form.instructions}${form.instructions ? ' ' : ''}${chip}.`.slice(0, 600),
                    )
                  }
                  className="rounded-[6px] bg-[color:var(--surface-soft)] px-2 py-1 text-[9px] font-medium text-muted shadow-[var(--shadow-xs)] transition-colors hover:text-ink"
                >
                  + {chip}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Início do atendimento"
              type="time"
              value={form.startHour}
              onChange={(event) => patch('startHour', event.target.value)}
            />
            <Input
              label="Fim do atendimento"
              type="time"
              value={form.endHour}
              onChange={(event) => patch('endHour', event.target.value)}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="field-label mb-0">Canais conectados</span>
              <span className="text-[9.5px] text-faint">Respostas automáticas 24/7</span>
            </div>
            <div className="space-y-2">
              {channelRows.map((channel) => (
                <div
                  key={channel.id}
                  className="flex items-center gap-3 rounded-[10px] bg-[color:var(--surface-soft)] px-3 py-2.5"
                >
                  <span
                    className="grid h-8 w-8 flex-none place-items-center rounded-[8px]"
                    style={{
                      color: `var(--${channel.tone}-ink)`,
                      backgroundColor: `var(--${channel.tone}-soft)`,
                    }}
                  >
                    <BrandIcon name={channel.id} size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11.5px] font-semibold text-ink">{channel.label}</p>
                    <p className="truncate text-[9.5px] text-muted">{channel.description}</p>
                  </div>
                  <Toggle
                    checked={form.channels[channel.id]}
                    onChange={(checked) =>
                      patch('channels', { ...form.channels, [channel.id]: checked })
                    }
                    label={`Conectar ${channel.label}`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[12px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] p-3.5">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]">
                <Sparkles size={14} />
              </span>
              <div>
                <p className="text-[12px] font-semibold text-ink">Configuração da IA</p>
                <p className="text-[10px] text-muted">Modelo usado para gerar respostas no simulador e nos canais.</p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Provider de IA"
                value={form.ai.provider}
                onChange={(e) => {
                  const provider = e.target.value as AgentSettings['ai']['provider']
                  setModels([])
                  setModelStatus({})
                  patch('ai', { ...form.ai, provider, model: defaultModelByProvider[provider] || form.ai.model })
                }}
                options={aiProviderOptions}
              />
              <Input
                label="Chave da API"
                type="password"
                value={form.ai.apiKey || ''}
                onChange={(e) => patch('ai', { ...form.ai, apiKey: e.target.value })}
                placeholder="Cole a chave da API da IA"
                autoComplete="off"
              />
              <div className="sm:col-span-2">
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    {models.length > 0 ? (
                      <Select
                        label="Modelo"
                        value={form.ai.model}
                        onChange={(e) => patch('ai', { ...form.ai, model: e.target.value })}
                        options={models.map((m) => ({
                          value: m.id,
                          label: m.free ? `${m.id} • Grátis` : m.note ? `${m.id} • ${m.note}` : m.id,
                        }))}
                      />
                    ) : (
                      <Input
                        label="Modelo"
                        value={form.ai.model}
                        onChange={(e) => patch('ai', { ...form.ai, model: e.target.value })}
                        placeholder="Ex.: gpt-4.1-mini"
                      />
                    )}
                  </div>
                  <Button size="sm" variant="soft" onClick={loadModels} loading={loadingModels} className="mb-[1px]">
                    Buscar modelos
                  </Button>
                </div>
                <p className="mt-1 text-[9.5px] text-faint">
                  Informe a chave e clique em “Buscar modelos” para listar os modelos do provider. Você também pode digitar o modelo manualmente. Indicadores: <span className="font-semibold text-[color:var(--success-ink)]">Grátis</span> = camada gratuita/free detectada; sem indicador = pago/plano ou verificação necessária.
                </p>
                {models.length > 0 ? (
                  <div className="mt-2 rounded-[9px] border border-[color:var(--line)] bg-[color:var(--bg)] p-2">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <p className="text-[9.5px] font-semibold text-muted">Disponibilidade dos modelos</p>
                      <button
                        type="button"
                        onClick={() => void testModels(models)}
                        disabled={testingModels}
                        className="text-[9px] font-semibold text-[color:var(--accent-ink)] disabled:opacity-50"
                      >
                        {testingModels ? 'Testando...' : 'Re-testar'}
                      </button>
                    </div>
                    <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
                      {models.slice(0, 20).map((m) => {
                        const status = modelStatus[m.id] || 'idle'
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => patch('ai', { ...form.ai, model: m.id })}
                            className={cn(
                              'flex w-full items-center gap-2 rounded-[6px] px-2 py-1 text-left text-[9.5px]',
                              form.ai.model === m.id ? 'bg-[color:var(--accent-soft)]' : 'hover:bg-[color:var(--surface-soft)]',
                            )}
                          >
                            <span
                              className={cn(
                                'h-1.5 w-1.5 flex-none rounded-full',
                                status === 'ok' ? 'bg-[color:var(--success)]' : status === 'error' ? 'bg-[color:var(--danger)]' : status === 'testing' ? 'bg-[color:var(--warning)] animate-pulse' : 'bg-[color:var(--text-3)]',
                              )}
                            />
                            <span className="min-w-0 flex-1 truncate text-ink">{m.id}</span>
                            {m.free ? <span className="rounded bg-[color:var(--success-soft)] px-1 py-0.5 text-[8px] font-semibold text-[color:var(--success-ink)]">Grátis</span> : null}
                            <span className={cn('text-[8px] font-medium', status === 'ok' ? 'text-[color:var(--success-ink)]' : status === 'error' ? 'text-[color:var(--danger-ink)]' : 'text-faint')}>
                              {status === 'ok' ? 'Ativo' : status === 'error' ? 'Indisponível' : status === 'testing' ? 'Testando' : 'Não testado'}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
              <Input
                label="Temperatura"
                type="number"
                min={0}
                max={2}
                step={0.1}
                value={String(form.ai.temperature)}
                onChange={(e) => patch('ai', { ...form.ai, temperature: Number(e.target.value) })}
              />
              <Input
                label="Máx. tokens"
                type="number"
                min={64}
                max={4000}
                step={1}
                value={String(form.ai.maxTokens)}
                onChange={(e) => patch('ai', { ...form.ai, maxTokens: Number(e.target.value) })}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button size="sm" variant="soft" onClick={testAi} loading={testingAi}>
                <Plug size={13} />
                Testar conexão IA
              </Button>
              <span className="text-[9.5px] text-faint">Usa a chave configurada no servidor.</span>
            </div>
            <p className="mt-2 text-[9.5px] leading-relaxed text-faint">
              <KeyRound size={11} className="mr-1 inline-block" />
              Você pode colar a chave da API aqui (salva na configuração do agente, protegida por RLS do Supabase) ou configurar no servidor via variável de ambiente (<code>OPENAI_API_KEY</code>, <code>GROQ_API_KEY</code>, etc.). A chave é usada apenas pelas rotas de API do servidor.
            </p>
          </div>

          <div className="rounded-[12px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] p-3.5">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[color:var(--success-soft)] text-[color:var(--success-ink)]">
                <Plug size={14} />
              </span>
              <div>
                <p className="text-[12px] font-semibold text-ink">Integração WhatsApp / Chatbot</p>
                <p className="text-[10px] text-muted">Configure o provider para receber e responder mensagens.</p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Provider"
                value={form.integration.whatsappProvider}
                onChange={(e) => patch('integration', { ...form.integration, whatsappProvider: e.target.value as AgentSettings['integration']['whatsappProvider'] })}
                options={whatsappProviderOptions}
              />
              <Input
                label="Token de verificação do webhook"
                value={form.integration.metaVerifyToken}
                onChange={(e) => patch('integration', { ...form.integration, metaVerifyToken: e.target.value })}
                placeholder="Token para validar webhook"
              />
            </div>

            {form.integration.whatsappProvider === 'meta_whatsapp' ? (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input label="Phone Number ID" value={form.integration.metaPhoneNumberId} onChange={(e) => patch('integration', { ...form.integration, metaPhoneNumberId: e.target.value })} />
                <Input label="Business Account ID" value={form.integration.metaBusinessAccountId} onChange={(e) => patch('integration', { ...form.integration, metaBusinessAccountId: e.target.value })} />
              </div>
            ) : null}

            {form.integration.whatsappProvider === 'evolution' ? (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input label="Base URL" value={form.integration.evolutionBaseUrl} onChange={(e) => patch('integration', { ...form.integration, evolutionBaseUrl: e.target.value })} placeholder="https://sua-evolution.com" />
                <Input label="Instância" value={form.integration.evolutionInstance} onChange={(e) => patch('integration', { ...form.integration, evolutionInstance: e.target.value })} />
              </div>
            ) : null}

            {form.integration.whatsappProvider === 'zapi' ? (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input label="Instance ID" value={form.integration.zapiInstanceId} onChange={(e) => patch('integration', { ...form.integration, zapiInstanceId: e.target.value })} />
                <Input label="Client Token" value={form.integration.zapiClientToken} onChange={(e) => patch('integration', { ...form.integration, zapiClientToken: e.target.value })} />
              </div>
            ) : null}

            {form.integration.whatsappProvider !== 'none' && whatsappTutorials[form.integration.whatsappProvider] ? (
              <div className="mt-3 rounded-[10px] border border-[color:var(--line)] bg-[color:var(--bg)] p-3 shadow-[var(--shadow-in-sm)]">
                <p className="text-[10.5px] font-semibold text-ink">
                  Passo a passo: {whatsappTutorials[form.integration.whatsappProvider].title}
                </p>
                <ol className="mt-2 space-y-1.5 text-[9.5px] leading-relaxed text-muted">
                  {whatsappTutorials[form.integration.whatsappProvider].steps.map((step, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-0.5 grid h-4 w-4 flex-none place-items-center rounded-full bg-[color:var(--accent-soft)] text-[8px] font-bold text-[color:var(--accent-ink)]">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                {whatsappTutorials[form.integration.whatsappProvider].env?.length ? (
                  <p className="mt-2 text-[9px] text-faint">
                    Variáveis de servidor sugeridas: {whatsappTutorials[form.integration.whatsappProvider].env!.map((v) => <code key={v} className="mr-1 rounded bg-[color:var(--surface-soft)] px-1 py-0.5">{v}</code>)}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="mt-3 rounded-[9px] bg-[color:var(--bg)] p-2.5 shadow-[var(--shadow-in-sm)]">
              <p className="text-[9.5px] font-semibold text-muted">Webhook do agente</p>
              <p className="mt-1 break-all text-[10px] text-ink">
                {typeof window !== 'undefined' ? `${window.location.origin}/api/webhooks/whatsapp/${form.id}` : `/api/webhooks/whatsapp/${form.id}`}
              </p>
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/api/webhooks/whatsapp/${form.id}`
                  void navigator.clipboard?.writeText(url)
                  toast({ title: 'Webhook copiado', description: 'URL copiada para a área de transferência.', tone: 'success' })
                }}
                className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-[color:var(--accent-ink)]"
              >
                <Copy size={12} /> Copiar URL
              </button>
            </div>
            <p className="mt-2 text-[9.5px] leading-relaxed text-faint">
              Tokens/chaves sensíveis devem ser configurados como variáveis de ambiente no servidor (Vercel). Os campos acima guardam configuração não sensível/identificadores.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[color:var(--line)] pt-4">
          <Button variant="accent" onClick={save} disabled={!dirty}>
            <Save size={14} />
            Salvar treinamento
          </Button>
          <Button variant="ghost" size="md" onClick={onTest}>
            <Sparkles size={14} />
            Testar agora
          </Button>
          <button
            type="button"
            onClick={restore}
            className="ml-auto flex items-center gap-1.5 text-[10px] font-semibold text-muted transition-colors hover:text-ink"
          >
            <RotateCcw size={11} />
            Restaurar padrão
          </button>
        </div>
      </motion.section>

      {/* Preview ------------------------------------------------------ */}
      <div className="space-y-4">
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="card overflow-hidden"
        >
          <div className="flex items-center gap-2.5 border-b border-[color:var(--line)] px-4 py-3">
            <span
              className="grid h-8 w-8 flex-none place-items-center rounded-[9px] text-white"
              style={{
                background: 'linear-gradient(145deg, #6b8fd7 0%, #4a6cb5 100%)',
                boxShadow: '2px 3px 8px rgba(82,121,199,0.3)',
              }}
            >
              <Bot size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11.5px] font-semibold text-ink">
                {form.name.trim() || 'Seu agente'}
              </p>
              <p className="flex items-center gap-1 text-[9px] text-[color:var(--success-ink)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--success)]" />
                Prévia em tempo real
              </p>
            </div>
            <Badge tone="accent">WhatsApp</Badge>
          </div>

          <div className="space-y-2.5 bg-[color:var(--surface-soft)] px-3.5 py-4">
            <div className="flex justify-start">
              <div className="max-w-[86%] rounded-[11px] rounded-tl-[4px] bg-[color:var(--bg)] px-3 py-2 text-[10.5px] leading-relaxed text-ink shadow-[var(--shadow-xs)]">
                Oi! Vi o site de vocês e quero entender melhor como funciona o atendimento com IA.
                <span className="mt-1 block text-[8px] text-faint">09:41</span>
              </div>
            </div>
            <div className="flex items-end justify-end gap-1.5">
              <div
                className="max-w-[86%] rounded-[11px] rounded-tr-[4px] px-3 py-2 text-[10.5px] leading-relaxed text-white"
                style={{
                  background: 'linear-gradient(145deg, #5b81cc, #4a6cb5)',
                  boxShadow: '2px 4px 10px rgba(82,121,199,0.24)',
                }}
              >
                {greetingFor(form.tone, form.name.trim() || 'Aurora')}
                <span className="mt-1 block text-[8px] text-white/65">09:41</span>
              </div>
              <span
                className="mb-1 grid h-5 w-5 flex-none place-items-center rounded-full text-white"
                style={{ background: 'linear-gradient(145deg, #6b8fd7, #4a6cb5)' }}
              >
                <Bot size={10} />
              </span>
            </div>
            <div className="flex justify-start">
              <div className="max-w-[86%] rounded-[11px] rounded-tl-[4px] bg-[color:var(--bg)] px-3 py-2 text-[10.5px] leading-relaxed text-ink shadow-[var(--shadow-xs)]">
                Quero um site novo para minha clínica. Quanto custa?
                <span className="mt-1 block text-[8px] text-faint">09:42</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 pl-1">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[color:var(--text-3)]" />
              <span
                className="h-1.5 w-1.5 animate-pulse rounded-full bg-[color:var(--text-3)]"
                style={{ animationDelay: '120ms' }}
              />
              <span
                className="h-1.5 w-1.5 animate-pulse rounded-full bg-[color:var(--text-3)]"
                style={{ animationDelay: '240ms' }}
              />
              <span className="ml-1 text-[8.5px] text-faint">{form.name || 'Aurora'} está digitando…</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 px-4 py-3">
            <p className="text-[9px] leading-relaxed text-faint">
              A prévia usa as instruções que ainda não foram salvas.
            </p>
            <Button size="sm" variant="soft" onClick={onTest}>
              Abrir simulador
              <ArrowUpRight size={12} />
            </Button>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="card p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-semibold text-ink">Qualidade do treinamento</p>
            <span className="text-[11px] font-semibold tabular-nums text-[color:var(--accent-ink)]">
              {quality}%
            </span>
          </div>
          <Progress value={quality} tone={quality >= 80 ? 'success' : 'accent'} height={7} className="mt-2.5" />
          <p className="mt-2 text-[10px] leading-relaxed text-muted">
            {quality >= 85
              ? 'Excelente! Seu agente tem contexto suficiente para conduzir conversas com autonomia.'
              : 'Quanto mais específicas as instruções, melhor a qualidade das respostas automáticas.'}
          </p>

          <div className="mt-4 space-y-2">
            {[
              {
                done: form.instructions.trim().length > 80,
                label: 'Instruções detalhadas de comportamento',
              },
              { done: form.goal.trim().length > 20, label: 'Objetivo de atendimento definido' },
              {
                done: Boolean(form.startHour && form.endHour),
                label: 'Janela de atendimento configurada',
              },
              {
                done: Object.values(form.channels).some(Boolean),
                label: 'Pelo menos um canal conectado',
              },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2 text-[10px]">
                <span
                  className={cn(
                    'grid h-4 w-4 flex-none place-items-center rounded-full',
                    item.done
                      ? 'bg-[color:var(--success-soft)] text-[color:var(--success-ink)]'
                      : 'bg-[color:var(--surface-soft)] text-[color:var(--text-3)]',
                  )}
                >
                  <CircleCheck size={11} strokeWidth={2.4} />
                </span>
                <span className={item.done ? 'text-muted' : 'text-ink'}>{item.label}</span>
              </div>
            ))}
          </div>
        </motion.section>

        <div className="card-flat space-y-2.5 p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
            <Info size={13} className="text-[color:var(--accent-ink)]" />
            Boas práticas
          </p>
          {[
            'Use frases curtas e faça uma pergunta por vez.',
            'Nunca informe valores fechados sem validação do time.',
            'Registre o canal de origem em todas as conversas.',
          ].map((tip) => (
            <div key={tip} className="flex items-start gap-2">
              <BadgeCheck size={12} className="mt-0.5 flex-none text-[color:var(--success-ink)]" />
              <p className="text-[9.5px] leading-relaxed text-muted">{tip}</p>
            </div>
          ))}
          <div className="flex items-center gap-2 border-t border-[color:var(--line)] pt-2.5 text-[9px] text-faint">
            <Clock3 size={11} />
            Última atualização há 2 horas
            <span className="ml-auto flex items-center gap-1">
              <ShieldCheck size={11} />
              Dados seguros
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
