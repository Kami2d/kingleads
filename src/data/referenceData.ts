import type {
  AgentSettings,
  DashboardPeriod,
  PeriodKey,
  Profile,
  TeamMember,
} from '../types'
import { addDays, formatShortDate, formatWeekday } from '../utils/date'
import { LEAD_ORIGIN_META } from './catalog'

/* ------------------------------------------------------------------ */
/*  Dados de referência da interface (não são registros do CRM)         */
/* ------------------------------------------------------------------ */

export const teamMembers: TeamMember[] = [
  { id: 'tm_1', name: 'Ana Souza', role: 'Executiva de contas', email: 'ana.souza@kingleads.com.br', color: '#6d8fc4', revenue: 62_400, deals: 14 },
  { id: 'tm_2', name: 'Bruno Lima', role: 'Consultor comercial', email: 'bruno.lima@kingleads.com.br', color: '#6fae90', revenue: 48_100, deals: 11 },
  { id: 'tm_3', name: 'Carla Mendes', role: 'Executiva de contas', email: 'carla.mendes@kingleads.com.br', color: '#9a86c6', revenue: 39_800, deals: 9 },
  { id: 'tm_4', name: 'Diego Rocha', role: 'SDR', email: 'diego.rocha@kingleads.com.br', color: '#c39a6b', revenue: 21_200, deals: 7 },
  { id: 'tm_5', name: 'Marina Alves', role: 'Gerente de projetos', email: 'marina.alves@kingleads.com.br', color: '#c18585', revenue: 12_800, deals: 5 },
]

export const owners = teamMembers.map((member) => member.name)

export const monthlyGoal = 220_000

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

/* ------------------------------------------------------------------ */
/*  Séries do dashboard                                                 */
/* ------------------------------------------------------------------ */

const labelsFor = (offsets: number[]) =>
  offsets.map((offset) => formatShortDate(addDays(new Date(), offset)))

const todayLabels = ['08h', '09h', '10h', '11h', '12h', '13h', '14h', '15h', '16h', '17h', '18h']
const weekLabels = [-6, -5, -4, -3, -2, -1, 0].map((offset) =>
  formatWeekday(addDays(new Date(), offset)),
)
const monthLabels = labelsFor([-28, -23, -18, -13, -8, -3, 0])
const quarterLabels = labelsFor([-84, -70, -56, -42, -28, -14, 0])

const sourceValues = (total: number) => {
  const entries: Array<[keyof typeof LEAD_ORIGIN_META, number]> = [
    ['instagram', 34],
    ['whatsapp', 27],
    ['indicacao', 18],
    ['site', 13],
    ['outros', 8],
  ]
  return entries.map(([origin, percent]) => ({
    origin,
    label: LEAD_ORIGIN_META[origin].label,
    percent,
    value: Math.round((total * percent) / 100),
  }))
}

const makePeriod = (
  labels: string[],
  current: number[],
  previous: number[],
  kpis: DashboardPeriod['kpis'],
  converted: number,
  total: number,
  funnelValues: number[],
): DashboardPeriod => ({
  labels,
  current,
  previous,
  kpis,
  conversion: { converted, open: total - converted },
  funnel: [
    { label: 'Novo lead', value: funnelValues[0], tone: 'accent' },
    { label: 'Contato realizado', value: funnelValues[1], tone: 'violet' },
    { label: 'Em negociação', value: funnelValues[2], tone: 'accent' },
    { label: 'Proposta enviada', value: funnelValues[3], tone: 'warning' },
    { label: 'Convertido', value: funnelValues[4], tone: 'success' },
    { label: 'Perdido', value: funnelValues[5], tone: 'danger' },
  ],
  sources: sourceValues(total),
})

export const dashboardData: Record<PeriodKey, DashboardPeriod> = {
  hoje: makePeriod(
    todayLabels,
    [2, 2, 3, 3, 3, 4, 3, 5, 4, 3, 2],
    [1, 2, 2, 3, 2, 3, 3, 4, 3, 2, 2],
    [
      { id: 'leads', label: 'Total de leads', value: '34', delta: 4.2, spark: [2, 3, 2, 4, 3, 5, 4, 6, 5, 4, 6] },
      { id: 'converted', label: 'Clientes convertidos', value: '6', delta: 2.1, spark: [1, 1, 2, 1, 2, 2, 3, 2, 3, 2, 3] },
      { id: 'conversion', label: 'Taxa de conversão', value: '17,6%', delta: 1.8, spark: [12, 14, 13, 16, 15, 18, 17, 19, 18, 17, 18] },
      { id: 'revenue', label: 'Receita gerada', value: 'R$ 8.420', delta: 6.4, spark: [820, 940, 880, 1240, 1120, 1680, 1540, 1920, 1780, 1640, 1410] },
    ],
    6,
    34,
    [34, 27, 16, 11, 6, 5],
  ),
  '7d': makePeriod(
    weekLabels,
    [16, 22, 19, 26, 31, 18, 12],
    [13, 18, 15, 21, 24, 14, 8],
    [
      { id: 'leads', label: 'Total de leads', value: '144', delta: 12.4, spark: [16, 22, 19, 26, 31, 18, 12] },
      { id: 'converted', label: 'Clientes convertidos', value: '32', delta: 8.2, spark: [3, 5, 4, 6, 7, 4, 3] },
      { id: 'conversion', label: 'Taxa de conversão', value: '22,2%', delta: 2.6, spark: [19, 21, 20, 23, 24, 21, 22] },
      { id: 'revenue', label: 'Receita gerada', value: 'R$ 48.750', delta: 18.3, spark: [5.2, 6.8, 6.1, 8.4, 9.2, 7.1, 5.9] },
    ],
    32,
    144,
    [144, 116, 71, 48, 32, 21],
  ),
  '30d': makePeriod(
    monthLabels,
    [64, 70, 67, 82, 88, 74, 71],
    [54, 60, 57, 72, 76, 63, 61],
    [
      { id: 'leads', label: 'Total de leads', value: '612', delta: 18.6, spark: [64, 70, 67, 82, 88, 74, 71] },
      { id: 'converted', label: 'Clientes convertidos', value: '148', delta: 14.3, spark: [12, 15, 14, 19, 22, 18, 16] },
      { id: 'conversion', label: 'Taxa de conversão', value: '24,2%', delta: 3.1, spark: [21, 22, 21, 24, 25, 23, 24] },
      { id: 'revenue', label: 'Receita gerada', value: 'R$ 184.320', delta: 22.8, spark: [19, 23, 21, 28, 31, 25, 23] },
    ],
    148,
    612,
    [612, 486, 298, 184, 148, 96],
  ),
  '90d': makePeriod(
    quarterLabels,
    [246, 268, 252, 291, 318, 276, 191],
    [201, 210, 198, 226, 248, 214, 164],
    [
      { id: 'leads', label: 'Total de leads', value: '1.842', delta: 26.1, spark: [246, 268, 252, 291, 318, 276, 191] },
      { id: 'converted', label: 'Clientes convertidos', value: '421', delta: 19.8, spark: [48, 54, 51, 62, 71, 60, 45] },
      { id: 'conversion', label: 'Taxa de conversão', value: '22,9%', delta: 4.2, spark: [19, 21, 20, 22, 24, 23, 23] },
      { id: 'revenue', label: 'Receita gerada', value: 'R$ 512.480', delta: 31.5, spark: [58, 66, 61, 82, 94, 79, 68] },
    ],
    421,
    1_842,
    [1_842, 1_496, 892, 566, 421, 289],
  ),
  personalizado: makePeriod(
    monthLabels,
    [64, 70, 67, 82, 88, 74, 71],
    [54, 60, 57, 72, 76, 63, 61],
    [
      { id: 'leads', label: 'Total de leads', value: '612', delta: 18.6, spark: [64, 70, 67, 82, 88, 74, 71] },
      { id: 'converted', label: 'Clientes convertidos', value: '148', delta: 14.3, spark: [12, 15, 14, 19, 22, 18, 16] },
      { id: 'conversion', label: 'Taxa de conversão', value: '24,2%', delta: 3.1, spark: [21, 22, 21, 24, 25, 23, 24] },
      { id: 'revenue', label: 'Receita gerada', value: 'R$ 184.320', delta: 22.8, spark: [19, 23, 21, 28, 31, 25, 23] },
    ],
    148,
    612,
    [612, 486, 298, 184, 148, 96],
  ),
}

export const agentMetrics = {
  attendances: 1_284,
  conversations: 862,
  capturedLeads: 327,
  conversionRate: 24.6,
  trends: { attendances: 12.4, conversations: 9.8, capturedLeads: 16.2, conversionRate: 3.4 },
}
