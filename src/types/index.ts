export type Theme = 'light' | 'dark'

export type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'violet'

/* ------------------------------------------------------------------ */
/*  Leads                                                              */
/* ------------------------------------------------------------------ */

export type LeadOrigin = 'instagram' | 'whatsapp' | 'indicacao' | 'site' | 'outros'

export type LeadStatus =
  | 'novo'
  | 'nao_contatado'
  | 'contatado'
  | 'qualificado'
  | 'em_negociacao'
  | 'convertido'
  | 'perdido'

export type InteractionType = 'nota' | 'ligacao' | 'email' | 'reuniao' | 'whatsapp'

export interface Interaction {
  id: string
  type: InteractionType
  description: string
  date: string
  author: string
}

export interface Lead {
  id: string
  name: string
  company: string
  phone: string
  email: string
  whatsapp?: string
  website?: string
  instagram?: string
  origin: LeadOrigin
  status: LeadStatus
  value: number
  owner: string
  createdAt: string
  notes: string
  interactions: Interaction[]
}

/* ------------------------------------------------------------------ */
/*  CRM                                                                */
/* ------------------------------------------------------------------ */

export type DealStage =
  | 'novo_contato'
  | 'primeiro_contato'
  | 'qualificacao'
  | 'negociacao'
  | 'proposta'
  | 'fechado'
  | 'perdido'

export type Priority = 'alta' | 'media' | 'baixa'

export interface DealNote {
  id: string
  text: string
  author: string
  date: string
}

export interface Deal {
  id: string
  title: string
  company: string
  contactName: string
  email: string
  phone: string
  value: number
  owner: string
  stage: DealStage
  priority: Priority
  lastInteraction: string
  createdAt: string
  notes: DealNote[]
}

/* ------------------------------------------------------------------ */
/*  Agendamentos                                                       */
/* ------------------------------------------------------------------ */

export type AppointmentType = 'reuniao' | 'ligacao' | 'apresentacao' | 'entrega' | 'retorno'

export interface Appointment {
  id: string
  title: string
  type: AppointmentType
  date: string
  start: string
  end: string
  contactName: string
  company?: string
  leadId?: string
  location?: string
  description?: string
  owner: string
}

/* ------------------------------------------------------------------ */
/*  Projetos                                                           */
/* ------------------------------------------------------------------ */

export type ProjectStatus =
  | 'planejamento'
  | 'andamento'
  | 'aguardando'
  | 'revisao'
  | 'concluido'
  | 'cancelado'

export interface ProjectTask {
  id: string
  title: string
  done: boolean
  assignee: string
  dueDate?: string
}

export interface ProjectUpdate {
  id: string
  text: string
  author: string
  date: string
}

export type ProjectAttachmentCategory = 'video' | 'artes'

/** Arquivo enviado ao bucket `project-files`; os bytes ficam no Storage e os metadados no projeto. */
export interface ProjectAttachment {
  id: string
  name: string
  path: string
  size: number
  type: string
  category: ProjectAttachmentCategory
  createdAt: string
}

export interface Project {
  id: string
  name: string
  client: string
  company: string
  value: number
  startDate: string
  dueDate: string
  status: ProjectStatus
  progress: number
  description: string
  owner: string
  notes: string
  tasks: ProjectTask[]
  updates: ProjectUpdate[]
  siteUrl?: string
  videoFormats?: string[]
  imageFormats?: string[]
  attachments?: ProjectAttachment[]
}

/* ------------------------------------------------------------------ */
/*  Cobranças                                                          */
/* ------------------------------------------------------------------ */

export type ChargeStatus = 'pago' | 'pendente' | 'vencido' | 'cancelado'

export type PaymentMethod = 'pix' | 'boleto' | 'cartao' | 'transferencia'

export interface Charge {
  id: string
  client: string
  company: string
  description: string
  value: number
  dueDate: string
  status: ChargeStatus
  method: PaymentMethod
  notes?: string
  createdAt: string
  paidAt?: string
  code: string
}

/* ------------------------------------------------------------------ */
/*  Dashboard                                                          */
/* ------------------------------------------------------------------ */

export type PeriodKey = 'hoje' | '7d' | '30d' | '90d' | 'personalizado'

export interface DashboardKpi {
  id: string
  label: string
  value: string
  delta: number
  spark: number[]
}

export interface FunnelStage {
  label: string
  value: number
  tone: Tone
}

export interface SourceItem {
  origin: LeadOrigin
  label: string
  value: number
  percent: number
}

export interface DashboardPeriod {
  labels: string[]
  current: number[]
  previous: number[]
  kpis: DashboardKpi[]
  conversion: { converted: number; open: number }
  funnel: FunnelStage[]
  sources: SourceItem[]
}

export type ActivityType = 'lead' | 'conversao' | 'reuniao' | 'cobranca' | 'projeto'

export interface Activity {
  id: string
  type: ActivityType
  title: string
  description: string
  actor: string
  date: string
}

/* ------------------------------------------------------------------ */
/*  Agente IA                                                          */
/* ------------------------------------------------------------------ */

export type AgentTone = 'formal' | 'amigavel' | 'direto' | 'consultivo'

export type AgentAiProvider = 'openai' | 'gemini' | 'anthropic' | 'groq' | 'openrouter' | 'custom'
export type AgentChannelProvider = 'none' | 'meta_whatsapp' | 'evolution' | 'zapi' | 'webhook'

export interface AgentAiConfig {
  provider: AgentAiProvider
  model: string
  temperature: number
  maxTokens: number
  apiKey?: string
  apiKeyConfigured?: boolean
}

export interface AgentIntegrationConfig {
  whatsappProvider: AgentChannelProvider
  webhookToken: string
  metaPhoneNumberId: string
  metaBusinessAccountId: string
  metaVerifyToken: string
  evolutionBaseUrl: string
  evolutionInstance: string
  zapiInstanceId: string
  zapiClientToken: string
}

export interface Agent {
  id: string
  name: string
  personality: string
  instructions: string
  tone: AgentTone
  goal: string
  startHour: string
  endHour: string
  channels: { whatsapp: boolean; instagram: boolean; site: boolean }
  active: boolean
  ai: AgentAiConfig
  integration: AgentIntegrationConfig
  createdAt: string
  updatedAt: string
}

/** Compatibilidade com código legado que ainda usa AgentSettings. */
export type AgentSettings = Agent

export interface Automation {
  id: string
  name: string
  description: string
  trigger: string
  enabled: boolean
  runs: number
  icon: 'reply' | 'followup' | 'qualify' | 'return' | 'notify'
  agentId?: string
}

export type ChatChannel = 'whatsapp' | 'instagram' | 'site'

export interface ChatMessage {
  id: string
  from: 'contact' | 'agent'
  text: string
  time: string
}

export interface Conversation {
  id: string
  agentId?: string
  name: string
  company: string
  channel: ChatChannel
  lastMessage: string
  time: string
  unread: number
  messages: ChatMessage[]
  externalId?: string
}

/* ------------------------------------------------------------------ */
/*  Conta & notificações                                               */
/* ------------------------------------------------------------------ */

export interface NotificationItem {
  id: string
  title: string
  description: string
  time: string
  read: boolean
  type: 'lead' | 'agenda' | 'cobranca' | 'projeto'
}

export interface TeamMember {
  id: string
  name: string
  role: string
  email: string
  color: string
  revenue: number
  deals: number
}

export interface Profile {
  name: string
  role: string
  email: string
  phone: string
  company: string
  plan: string
}
