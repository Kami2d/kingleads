import type {
  ActivityType,
  AppointmentType,
  ChargeStatus,
  DealStage,
  LeadOrigin,
  LeadStatus,
  PaymentMethod,
  Priority,
  ProjectStatus,
  Tone,
} from '../types'

export interface MetaEntry {
  label: string
  tone: Tone
}

export const LEAD_STATUS_META: Record<LeadStatus, MetaEntry> = {
  novo: { label: 'Novo', tone: 'accent' },
  nao_contatado: { label: 'Não contatado', tone: 'neutral' },
  contatado: { label: 'Contatado', tone: 'violet' },
  qualificado: { label: 'Qualificado', tone: 'warning' },
  em_negociacao: { label: 'Em negociação', tone: 'accent' },
  convertido: { label: 'Convertido', tone: 'success' },
  perdido: { label: 'Perdido', tone: 'danger' },
}

export const LEAD_ORIGIN_META: Record<LeadOrigin, { label: string; short: string }> = {
  instagram: { label: 'Instagram', short: 'IG' },
  whatsapp: { label: 'WhatsApp', short: 'WA' },
  indicacao: { label: 'Indicação', short: 'IN' },
  site: { label: 'Site', short: 'ST' },
  outros: { label: 'Outros', short: 'OU' },
}

export const LEAD_STATUS_OPTIONS = Object.entries(LEAD_STATUS_META).map(([value, meta]) => ({
  value: value as LeadStatus,
  label: meta.label,
}))

export const LEAD_ORIGIN_OPTIONS = Object.entries(LEAD_ORIGIN_META).map(([value, meta]) => ({
  value: value as LeadOrigin,
  label: meta.label,
}))

export const DEAL_STAGES: DealStage[] = [
  'novo_contato',
  'primeiro_contato',
  'qualificacao',
  'negociacao',
  'proposta',
  'fechado',
  'perdido',
]

export const DEAL_STAGE_META: Record<DealStage, MetaEntry> = {
  novo_contato: { label: 'Novo contato', tone: 'neutral' },
  primeiro_contato: { label: 'Primeiro contato', tone: 'violet' },
  qualificacao: { label: 'Qualificação', tone: 'accent' },
  negociacao: { label: 'Negociação', tone: 'warning' },
  proposta: { label: 'Proposta enviada', tone: 'accent' },
  fechado: { label: 'Fechado', tone: 'success' },
  perdido: { label: 'Perdido', tone: 'danger' },
}

export const PRIORITY_META: Record<Priority, MetaEntry> = {
  alta: { label: 'Alta', tone: 'danger' },
  media: { label: 'Média', tone: 'warning' },
  baixa: { label: 'Baixa', tone: 'neutral' },
}

export const PRIORITY_OPTIONS = (['alta', 'media', 'baixa'] as Priority[]).map((value) => ({
  value,
  label: PRIORITY_META[value].label,
}))

export const APPOINTMENT_TYPE_META: Record<AppointmentType, MetaEntry> = {
  reuniao: { label: 'Reunião', tone: 'accent' },
  ligacao: { label: 'Ligação', tone: 'success' },
  apresentacao: { label: 'Apresentação', tone: 'violet' },
  entrega: { label: 'Entrega', tone: 'warning' },
  retorno: { label: 'Retorno comercial', tone: 'neutral' },
}

export const APPOINTMENT_TYPES = Object.keys(APPOINTMENT_TYPE_META) as AppointmentType[]

export const PROJECT_STATUS_META: Record<ProjectStatus, MetaEntry> = {
  planejamento: { label: 'Planejamento', tone: 'neutral' },
  andamento: { label: 'Em andamento', tone: 'accent' },
  aguardando: { label: 'Aguardando cliente', tone: 'warning' },
  revisao: { label: 'Em revisão', tone: 'violet' },
  concluido: { label: 'Concluído', tone: 'success' },
  cancelado: { label: 'Cancelado', tone: 'danger' },
}

export const PROJECT_STATUS_OPTIONS = Object.entries(PROJECT_STATUS_META).map(
  ([value, meta]) => ({ value: value as ProjectStatus, label: meta.label }),
)

export const CHARGE_STATUS_META: Record<ChargeStatus, MetaEntry> = {
  pago: { label: 'Pago', tone: 'success' },
  pendente: { label: 'Pendente', tone: 'warning' },
  vencido: { label: 'Vencido', tone: 'danger' },
  cancelado: { label: 'Cancelado', tone: 'neutral' },
}

export const CHARGE_STATUS_OPTIONS = Object.entries(CHARGE_STATUS_META).map(
  ([value, meta]) => ({ value: value as ChargeStatus, label: meta.label }),
)

export const PAYMENT_METHOD_META: Record<PaymentMethod, { label: string }> = {
  pix: { label: 'Pix' },
  boleto: { label: 'Boleto' },
  cartao: { label: 'Cartão de crédito' },
  transferencia: { label: 'Transferência' },
}

export const PAYMENT_METHOD_OPTIONS = Object.entries(PAYMENT_METHOD_META).map(
  ([value, meta]) => ({ value: value as PaymentMethod, label: meta.label }),
)

export const ACTIVITY_META: Record<ActivityType, MetaEntry> = {
  lead: { label: 'Novo lead', tone: 'accent' },
  conversao: { label: 'Conversão', tone: 'success' },
  reuniao: { label: 'Agendamento', tone: 'violet' },
  cobranca: { label: 'Cobrança', tone: 'warning' },
  projeto: { label: 'Projeto', tone: 'neutral' },
}

export const INTERACTION_META: Record<string, { label: string; tone: Tone }> = {
  nota: { label: 'Nota', tone: 'neutral' },
  ligacao: { label: 'Ligação', tone: 'success' },
  email: { label: 'E-mail', tone: 'accent' },
  reuniao: { label: 'Reunião', tone: 'violet' },
  whatsapp: { label: 'WhatsApp', tone: 'success' },
}

export const AGENT_TONE_OPTIONS: Array<{ value: 'formal' | 'amigavel' | 'direto' | 'consultivo'; label: string; description: string }> = [
  { value: 'formal', label: 'Formal', description: 'Linguagem profissional e cuidadosa.' },
  { value: 'amigavel', label: 'Amigável', description: 'Próxima, leve e acolhedora.' },
  { value: 'direto', label: 'Direto', description: 'Objetivo, sem rodeios.' },
  { value: 'consultivo', label: 'Consultivo', description: 'Faz perguntas e orienta a decisão.' },
]

export const TONE_STYLES: Record<Tone, { color: string; bg: string }> = {
  neutral: { color: 'var(--neutral-ink)', bg: 'var(--neutral-soft)' },
  accent: { color: 'var(--accent-ink)', bg: 'var(--accent-soft)' },
  success: { color: 'var(--success-ink)', bg: 'var(--success-soft)' },
  warning: { color: 'var(--warning-ink)', bg: 'var(--warning-soft)' },
  danger: { color: 'var(--danger-ink)', bg: 'var(--danger-soft)' },
  violet: { color: 'var(--violet-ink)', bg: 'var(--violet-soft)' },
}

export const TONE_HEX: Record<Tone, string> = {
  neutral: '#929baa',
  accent: '#7898d4',
  success: '#6dbf97',
  warning: '#d9b26b',
  danger: '#dd8a8a',
  violet: '#b3a6e4',
}

export const PERIOD_OPTIONS = [
  { value: 'hoje', label: 'Hoje' },
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: '90d', label: '90 dias' },
  { value: 'personalizado', label: 'Personalizado' },
] as const

export const SIDEBAR_ITEMS = [
  { to: '/', label: 'Dashboard', description: 'Visão geral da operação' },
  { to: '/leads', label: 'Leads', description: 'Prospecção e oportunidades' },
  { to: '/crm', label: 'CRM', description: 'Pipeline comercial' },
  { to: '/agendamentos', label: 'Agendamentos', description: 'Agenda e compromissos' },
  { to: '/projetos', label: 'Meus Projetos', description: 'Entregas e andamento' },
  { to: '/agente-ia', label: 'Agente de IA', description: 'Automação de atendimento' },
  { to: '/cobrancas', label: 'Cobrar Clientes', description: 'Financeiro e cobranças' },
  { to: '/configuracoes', label: 'Configurações', description: 'Conta e preferências' },
] as const
