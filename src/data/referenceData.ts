import type { AgentSettings, Profile } from '../types'

/* ------------------------------------------------------------------ */
/*  Valores padrão de configuração (não são registros do CRM)           */
/* ------------------------------------------------------------------ */

export const profileSeed: Profile = {
  name: 'Rafael Monteiro',
  role: 'Head de Vendas',
  email: 'rafael@kingleads.com.br',
  phone: '(11) 99812-4470',
  company: 'KingLeads Studio',
  plan: 'KingLeads Pro',
}

export const agentSettingsSeed: AgentSettings = {
  name: 'Aurora',
  personality: 'Consultora atenciosa e proativa',
  instructions:
    'Sempre cumprimente pelo nome, entenda a dor do cliente antes de falar de preço e conduza a conversa para um diagnóstico rápido. Nunca prometa prazos sem validar com o time. Ao identificar interesse real, colete nome, empresa, e-mail e WhatsApp e encaminhe para o responsável comercial.',
  tone: 'consultivo',
  goal: 'Qualificar leads, responder dúvidas iniciais e agendar diagnósticos com o time comercial.',
  startHour: '08:00',
  endHour: '19:00',
  channels: { whatsapp: true, instagram: true, site: true },
  active: true,
}

/** Métricas estáticas da página do agente — ainda não derivadas do banco. */
export const agentMetrics = {
  attendances: 1_284,
  conversations: 862,
  capturedLeads: 327,
  conversionRate: 24.6,
  trends: { attendances: 12.4, conversations: 9.8, capturedLeads: 16.2, conversionRate: 3.4 },
}
