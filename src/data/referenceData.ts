import type { Agent, Profile } from '../types'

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

export function createDefaultAgent(overrides: Partial<Agent> = {}): Agent {
  const now = new Date().toISOString()
  return {
    id: `agent-${Math.random().toString(36).slice(2, 10)}`,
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
    ai: {
      provider: 'openai',
      model: 'gpt-4.1-mini',
      temperature: 0.4,
      maxTokens: 600,
    },
    integration: {
      whatsappProvider: 'none',
      webhookToken: '',
      metaPhoneNumberId: '',
      metaBusinessAccountId: '',
      metaVerifyToken: '',
      evolutionBaseUrl: '',
      evolutionInstance: '',
      zapiInstanceId: '',
      zapiClientToken: '',
    },
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

export const agentSettingsSeed: Agent = createDefaultAgent()


