import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import type {
  Activity,
  ActivityType,
  Agent,
  AgentSettings,
  Appointment,
  Automation,
  Charge,
  ChatMessage,
  Conversation,
  Deal,
  DealNote,
  DealStage,
  Interaction,
  Lead,
  NotificationItem,
  Profile,
  Project,
  ProjectTask,
} from '../types'
import { createDefaultAgent, profileSeed } from '../data/referenceData'
import { isSupabaseConfigured } from '../lib/supabase'
import { useSupabaseCollection, useSupabaseSetting } from '../hooks/useSupabaseState'
import { uid } from '../utils/id'
import { combineDateAndTime } from '../utils/date'

export type NewLeadInput = Omit<Lead, 'id' | 'interactions' | 'createdAt'> & {
  createdAt?: string
}
export type NewDealInput = Omit<Deal, 'id' | 'notes' | 'createdAt' | 'lastInteraction'> & {
  notes?: DealNote[]
}
export type NewAppointmentInput = Omit<Appointment, 'id'>
export type NewChargeInput = Omit<Charge, 'id' | 'createdAt' | 'code' | 'status'> & {
  status?: Charge['status']
  code?: string
}
export type NewProjectInput = Omit<Project, 'id' | 'tasks' | 'updates'> & {
  /** Id gerado pelo formulário para que os anexos já possam ser enviados na criação. */
  id?: string
  tasks?: ProjectTask[]
  updates?: Project['updates']
}

interface AppDataContextValue {
  dataState: {
    configured: boolean
    loading: boolean
    error: string | null
  }

  profile: Profile
  updateProfile: (patch: Partial<Profile>) => void
  owners: string[]

  leads: Lead[]
  addLead: (input: NewLeadInput) => Lead
  addLeads: (inputs: NewLeadInput[]) => void
  updateLead: (lead: Lead) => void
  deleteLead: (id: string) => void
  deleteLeads: (ids: string[]) => void
  addInteraction: (leadId: string, interaction: Omit<Interaction, 'id' | 'date'>) => void

  deals: Deal[]
  addDeal: (input: NewDealInput) => Deal
  updateDeal: (deal: Deal) => void
  deleteDeal: (id: string) => void
  moveDeal: (id: string, stage: DealStage) => void
  addDealNote: (dealId: string, text: string, author: string) => void

  appointments: Appointment[]
  addAppointment: (input: NewAppointmentInput) => Appointment
  updateAppointment: (appointment: Appointment) => void
  deleteAppointment: (id: string) => void

  projects: Project[]
  addProject: (input: NewProjectInput) => Project
  updateProject: (project: Project) => void
  deleteProject: (id: string) => void
  updateProjectProgress: (id: string, progress: number) => void
  updateProjectNotes: (id: string, notes: string) => void
  addProjectTask: (id: string, title: string, assignee: string, dueDate?: string) => void
  toggleProjectTask: (projectId: string, taskId: string) => void
  addProjectUpdate: (id: string, text: string) => void

  charges: Charge[]
  addCharge: (input: NewChargeInput) => Charge
  updateCharge: (charge: Charge) => void
  markChargePaid: (id: string) => void
  cancelCharge: (id: string) => void
  deleteCharge: (id: string) => void

  activities: Activity[]
  notifications: NotificationItem[]
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void

  agents: Agent[]
  selectedAgentId: string | null
  setSelectedAgentId: (id: string) => void
  addAgent: (input?: Partial<Agent>) => Agent
  updateAgent: (agent: Agent) => void
  deleteAgent: (id: string) => void

  /** Compat: agente selecionado/primário */
  agentSettings: AgentSettings
  updateAgentSettings: (patch: Partial<AgentSettings>) => void
  toggleAgentActive: () => void

  automations: Automation[]
  toggleAutomation: (id: string) => void

  conversations: Conversation[]
  appendMessage: (conversationId: string, message: Omit<ChatMessage, 'id'>) => void
  markConversationRead: (conversationId: string) => void
}

const AppDataContext = createContext<AppDataContextValue | null>(null)

/** Perfil inicial do usuário autenticado, usado apenas se não houver registro salvo. */
function profileForUser(user: User): Profile {
  const email = user.email ?? ''
  const name = (email.split('@')[0] || '')
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

  return {
    ...profileSeed,
    name: name || profileSeed.name,
    email,
    role: 'Administrador',
  }
}

export function AppDataProvider({
  children,
  user,
}: {
  children: ReactNode
  user: User
}) {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const profileFallback = useMemo(() => profileForUser(user), [user])

  const reportError = (key: string) => (message: string | null) => {
    setErrors((current) => {
      if (message === null) {
        if (!current[key]) return current
        const next = { ...current }
        delete next[key]
        return next
      }
      if (current[key] === message) return current
      return { ...current, [key]: message }
    })
  }

  const profileState = useSupabaseSetting<Profile>(
    'profile',
    profileFallback,
    reportError('profile'),
  )
  const agentsState = useSupabaseCollection<Agent>('agents', reportError('agents'))
  const leadsState = useSupabaseCollection<Lead>('leads', reportError('leads'))
  const dealsState = useSupabaseCollection<Deal>('deals', reportError('deals'))
  const appointmentsState = useSupabaseCollection<Appointment>('appointments', reportError('appointments'))
  const projectsState = useSupabaseCollection<Project>('projects', reportError('projects'))
  const chargesState = useSupabaseCollection<Charge>('charges', reportError('charges'))
  const activitiesState = useSupabaseCollection<Activity>('activities', reportError('activities'))
  const notificationsState = useSupabaseCollection<NotificationItem>('notifications', reportError('notifications'))
  const automationsState = useSupabaseCollection<Automation>('automations', reportError('automations'))
  const conversationsState = useSupabaseCollection<Conversation>('conversations', reportError('conversations'))

  const { value: profile, setValue: setProfile } = profileState
  const { data: agents, setData: setAgents } = agentsState
  const { data: leads, setData: setLeads } = leadsState
  const { data: deals, setData: setDeals } = dealsState
  const { data: appointments, setData: setAppointments } = appointmentsState
  const { data: projects, setData: setProjects } = projectsState
  const { data: charges, setData: setCharges } = chargesState
  const { data: activities, setData: setActivities } = activitiesState
  const { data: notifications, setData: setNotifications } = notificationsState
  const { data: automations, setData: setAutomations } = automationsState
  const { data: conversations, setData: setConversations } = conversationsState

  const [selectedAgentId, setSelectedAgentIdState] = useState<string | null>(null)

  const owners = useMemo(() => {
    const names = new Set<string>([profile.name])
    for (const item of [...leads, ...deals, ...projects, ...appointments]) {
      if (item.owner?.trim()) names.add(item.owner.trim())
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [profile.name, leads, deals, projects, appointments])

  useEffect(() => {
    if (agentsState.loading) return
    if (errors.agents) return
    if (agents.length === 0) {
      const seed = createDefaultAgent()
      setAgents([seed])
      setSelectedAgentIdState(seed.id)
      return
    }
    const defaults = createDefaultAgent()
    const normalized = agents.map((agent) => ({
      ...defaults,
      ...agent,
      channels: { ...defaults.channels, ...(agent.channels || {}) },
      ai: { ...defaults.ai, ...(agent.ai || {}) },
      integration: { ...defaults.integration, ...(agent.integration || {}) },
    }))
    const changed = JSON.stringify(normalized) !== JSON.stringify(agents)
    if (changed) {
      setAgents(normalized)
      return
    }
    if (!selectedAgentId || !agents.some((agent) => agent.id === selectedAgentId)) {
      setSelectedAgentIdState(agents[0].id)
    }
  }, [agents, agentsState.loading, selectedAgentId, setAgents, errors.agents])

  const dataState = useMemo(
    () => ({
      configured: isSupabaseConfigured,
      loading:
        profileState.loading ||
        agentsState.loading ||
        leadsState.loading ||
        dealsState.loading ||
        appointmentsState.loading ||
        projectsState.loading ||
        chargesState.loading ||
        activitiesState.loading ||
        notificationsState.loading ||
        automationsState.loading ||
        conversationsState.loading,
      error: Object.values(errors)[0] ?? null,
    }),
    [
      profileState.loading,
      agentsState.loading,
      leadsState.loading,
      dealsState.loading,
      appointmentsState.loading,
      projectsState.loading,
      chargesState.loading,
      activitiesState.loading,
      notificationsState.loading,
      automationsState.loading,
      conversationsState.loading,
      errors,
    ],
  )

  const logActivity = (
    type: ActivityType,
    title: string,
    description: string,
    actor = profile.name,
  ) => {
    const activity: Activity = {
      id: uid('act'),
      type,
      title,
      description,
      actor,
      date: new Date().toISOString(),
    }
    setActivities((current) => [activity, ...current].slice(0, 14))
  }

  const updateProfile = (patch: Partial<Profile>) => {
    setProfile((current) => ({ ...current, ...patch }))
  }

  /* ----------------------------- Leads ----------------------------- */

  const addLead = (input: NewLeadInput) => {
    const lead: Lead = {
      ...input,
      id: uid('lead'),
      createdAt: input.createdAt ?? new Date().toISOString(),
      interactions: [],
    }
    setLeads((current) => [lead, ...current])
    logActivity('lead', 'Novo lead cadastrado', `${lead.name} · ${lead.company}`)
    return lead
  }

  const addLeads = (inputs: NewLeadInput[]) => {
    const created = inputs.map((input) => ({
      ...input,
      id: uid('lead'),
      createdAt: input.createdAt ?? new Date().toISOString(),
      interactions: [],
    }))
    setLeads((current) => [...created, ...current])
    logActivity(
      'lead',
      'Leads importados',
      `${created.length} novos leads adicionados à base`,
    )
  }

  const updateLead = (lead: Lead) => {
    setLeads((current) => current.map((item) => (item.id === lead.id ? lead : item)))
  }

  const deleteLead = (id: string) => {
    setLeads((current) => current.filter((item) => item.id !== id))
  }

  const deleteLeads = (ids: string[]) => {
    setLeads((current) => current.filter((item) => !ids.includes(item.id)))
  }

  const addInteraction = (leadId: string, interaction: Omit<Interaction, 'id' | 'date'>) => {
    setLeads((current) =>
      current.map((lead) =>
        lead.id === leadId
          ? {
              ...lead,
              interactions: [
                { ...interaction, id: uid('it'), date: new Date().toISOString() },
                ...lead.interactions,
              ],
            }
          : lead,
      ),
    )
  }

  /* ------------------------------ CRM ------------------------------ */

  const addDeal = (input: NewDealInput) => {
    const deal: Deal = {
      ...input,
      id: uid('deal'),
      createdAt: new Date().toISOString(),
      lastInteraction: new Date().toISOString(),
      notes: input.notes ?? [],
    }
    setDeals((current) => [deal, ...current])
    logActivity('lead', 'Novo negócio criado', `${deal.company} · ${deal.title}`)
    return deal
  }

  const updateDeal = (deal: Deal) => {
    setDeals((current) => current.map((item) => (item.id === deal.id ? deal : item)))
  }

  const deleteDeal = (id: string) => {
    setDeals((current) => current.filter((item) => item.id !== id))
  }

  const moveDeal = (id: string, stage: DealStage) => {
    setDeals((current) =>
      current.map((deal) =>
        deal.id === id
          ? { ...deal, stage, lastInteraction: new Date().toISOString() }
          : deal,
      ),
    )
    const deal = deals.find((item) => item.id === id)
    if (deal && deal.stage !== stage) {
      logActivity(
        'conversao',
        stage === 'fechado' ? 'Negócio fechado' : 'Negócio movimentado',
        `${deal.company} · ${stage === 'fechado' ? 'fechado com sucesso' : 'etapa atualizada'}`,
      )
    }
  }

  const addDealNote = (dealId: string, text: string, author: string) => {
    const note: DealNote = { id: uid('dn'), text, author, date: new Date().toISOString() }
    setDeals((current) =>
      current.map((deal) =>
        deal.id === dealId ? { ...deal, notes: [note, ...deal.notes] } : deal,
      ),
    )
  }

  /* -------------------------- Agendamentos ------------------------- */

  const addAppointment = (input: NewAppointmentInput) => {
    const appointment: Appointment = { ...input, id: uid('appt') }
    setAppointments((current) => [...current, appointment])
    logActivity(
      'reuniao',
      'Agendamento criado',
      `${appointment.title} · ${appointment.contactName}`,
    )
    return appointment
  }

  const updateAppointment = (appointment: Appointment) => {
    setAppointments((current) =>
      current.map((item) => (item.id === appointment.id ? appointment : item)),
    )
  }

  const deleteAppointment = (id: string) => {
    setAppointments((current) => current.filter((item) => item.id !== id))
  }

  /* ---------------------------- Projetos --------------------------- */

  const addProject = (input: NewProjectInput) => {
    const project: Project = {
      ...input,
      id: input.id ?? uid('proj'),
      tasks: input.tasks ?? [],
      updates: input.updates ?? [],
    }
    setProjects((current) => [project, ...current])
    logActivity('projeto', 'Projeto criado', `${project.company} · ${project.name}`)
    return project
  }

  const updateProject = (project: Project) => {
    setProjects((current) => current.map((item) => (item.id === project.id ? project : item)))
  }

  const deleteProject = (id: string) => {
    setProjects((current) => current.filter((item) => item.id !== id))
  }

  const updateProjectProgress = (id: string, progress: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(progress)))
    setProjects((current) =>
      current.map((project) =>
        project.id === id
          ? {
              ...project,
              progress: clamped,
              status:
                clamped === 100
                  ? 'concluido'
                  : project.status === 'concluido' && clamped < 100
                    ? 'andamento'
                    : project.status,
              updates: [
                {
                  id: uid('pu'),
                  text: `Progresso atualizado para ${clamped}%.`,
                  author: profile.name,
                  date: new Date().toISOString(),
                },
                ...project.updates,
              ],
            }
          : project,
      ),
    )
  }

  const updateProjectNotes = (id: string, notes: string) => {
    setProjects((current) =>
      current.map((project) => (project.id === id ? { ...project, notes } : project)),
    )
  }

  const addProjectTask = (id: string, title: string, assignee: string, dueDate?: string) => {
    const task: ProjectTask = { id: uid('pt'), title, done: false, assignee, dueDate }
    setProjects((current) =>
      current.map((project) =>
        project.id === id ? { ...project, tasks: [...project.tasks, task] } : project,
      ),
    )
  }

  const toggleProjectTask = (projectId: string, taskId: string) => {
    setProjects((current) =>
      current.map((project) =>
        project.id === projectId
          ? {
              ...project,
              tasks: project.tasks.map((task) =>
                task.id === taskId ? { ...task, done: !task.done } : task,
              ),
            }
          : project,
      ),
    )
  }

  const addProjectUpdate = (id: string, text: string) => {
    setProjects((current) =>
      current.map((project) =>
        project.id === id
          ? {
              ...project,
              updates: [
                {
                  id: uid('pu'),
                  text,
                  author: profile.name,
                  date: new Date().toISOString(),
                },
                ...project.updates,
              ],
            }
          : project,
      ),
    )
    logActivity('projeto', 'Projeto atualizado', text)
  }

  /* ---------------------------- Cobranças -------------------------- */

  const addCharge = (input: NewChargeInput) => {
    const charge: Charge = {
      ...input,
      id: uid('chg'),
      status: input.status ?? 'pendente',
      createdAt: new Date().toISOString(),
      code:
        input.code ??
        `00020126580014BR.GOV.BCB.PIX0136${uid('pix')}-4d67-b1f0-7a2f0e8d4c115204000053039865405`,
    }
    setCharges((current) => [charge, ...current])
    logActivity('cobranca', 'Cobrança gerada', `${charge.company} · ${charge.description}`)
    return charge
  }

  const updateCharge = (charge: Charge) => {
    setCharges((current) => current.map((item) => (item.id === charge.id ? charge : item)))
  }

  const markChargePaid = (id: string) => {
    setCharges((current) =>
      current.map((charge) =>
        charge.id === id
          ? { ...charge, status: 'pago', paidAt: new Date().toISOString() }
          : charge,
      ),
    )
    const charge = charges.find((item) => item.id === id)
    if (charge) {
      logActivity('cobranca', 'Pagamento recebido', `${charge.company} · ${charge.description}`)
    }
  }

  const cancelCharge = (id: string) => {
    setCharges((current) =>
      current.map((charge) => (charge.id === id ? { ...charge, status: 'cancelado' } : charge)),
    )
  }

  const deleteCharge = (id: string) => {
    setCharges((current) => current.filter((charge) => charge.id !== id))
  }

  /* ------------------------- Notificações -------------------------- */

  const markNotificationRead = (id: string) => {
    setNotifications((current) =>
      current.map((item) => (item.id === id ? { ...item, read: true } : item)),
    )
  }

  const markAllNotificationsRead = () => {
    setNotifications((current) => current.map((item) => ({ ...item, read: true })))
  }

  /* --------------------------- Agente IA --------------------------- */

  const fallbackAgent = useMemo(() => createDefaultAgent({ id: 'agent-fallback', name: 'Aurora' }), [])
  const agentSettings = agents.find((agent) => agent.id === selectedAgentId) ?? agents[0] ?? fallbackAgent

  const setSelectedAgentId = (id: string) => setSelectedAgentIdState(id)

  const addAgent = (input: Partial<Agent> = {}) => {
    const agent = createDefaultAgent({
      name: input.name?.trim() || `Agente ${agents.length + 1}`,
      ...input,
      id: input.id || `agent-${uid('ag').replace('ag_', '')}`,
    })
    setAgents((current) => [...current, agent])
    setSelectedAgentIdState(agent.id)
    return agent
  }

  const updateAgent = (agent: Agent) => {
    setAgents((current) =>
      current.map((item) => (item.id === agent.id ? { ...agent, updatedAt: new Date().toISOString() } : item)),
    )
  }

  const deleteAgent = (id: string) => {
    setAgents((current) => {
      const next = current.filter((item) => item.id !== id)
      if (next.length === 0) {
        const seed = createDefaultAgent()
        setSelectedAgentIdState(seed.id)
        return [seed]
      }
      if (selectedAgentId === id) setSelectedAgentIdState(next[0].id)
      return next
    })
  }

  const updateAgentSettings = (patch: Partial<AgentSettings>) => {
    const targetId = agentSettings.id
    setAgents((current) =>
      current.map((item) =>
        item.id === targetId ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item,
      ),
    )
  }

  const toggleAgentActive = () => {
    const targetId = agentSettings.id
    setAgents((current) =>
      current.map((item) =>
        item.id === targetId ? { ...item, active: !item.active, updatedAt: new Date().toISOString() } : item,
      ),
    )
  }

  const toggleAutomation = (id: string) => {
    setAutomations((current) =>
      current.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item)),
    )
  }

  /* --------------------------- Conversas --------------------------- */

  const appendMessage = (conversationId: string, message: Omit<ChatMessage, 'id'>) => {
    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === conversationId
          ? {
              ...conversation,
              lastMessage: message.text,
              time: message.time,
              messages: [...conversation.messages, { ...message, id: uid('msg') }],
            }
          : conversation,
      ),
    )
  }

  const markConversationRead = (conversationId: string) => {
    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === conversationId ? { ...conversation, unread: 0 } : conversation,
      ),
    )
  }

  return (
    <AppDataContext.Provider
      value={{
        dataState,
        profile,
        updateProfile,
        owners,
        leads,
        addLead,
        addLeads,
        updateLead,
        deleteLead,
        deleteLeads,
        addInteraction,
        deals,
        addDeal,
        updateDeal,
        deleteDeal,
        moveDeal,
        addDealNote,
        appointments,
        addAppointment,
        updateAppointment,
        deleteAppointment,
        projects,
        addProject,
        updateProject,
        deleteProject,
        updateProjectProgress,
        updateProjectNotes,
        addProjectTask,
        toggleProjectTask,
        addProjectUpdate,
        charges,
        addCharge,
        updateCharge,
        markChargePaid,
        cancelCharge,
        deleteCharge,
        activities,
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
        agents,
        selectedAgentId,
        setSelectedAgentId,
        addAgent,
        updateAgent,
        deleteAgent,
        agentSettings,
        updateAgentSettings,
        toggleAgentActive,
        automations,
        toggleAutomation,
        conversations,
        appendMessage,
        markConversationRead,
      }}
    >
      {children}
    </AppDataContext.Provider>
  )
}

export function useAppData() {
  const context = useContext(AppDataContext)
  if (!context) throw new Error('useAppData deve ser usado dentro de AppDataProvider')
  return context
}

/** Helper for forms that need a full ISO date from a date + time pair. */
export function appointmentISO(date: string, time: string) {
  return combineDateAndTime(date, time)
}
