/**
 * Camada de serviço preparada para a futura API.
 *
 * A interface do KingLeads consome os dados de `data/referenceData.ts` através do
 * AppDataContext nesta primeira etapa. Ao conectar o backend, basta substituir
 * as implementações abaixo por chamadas `fetch` mantendo os mesmos contratos.
 */

import type {
  Appointment,
  Charge,
  Deal,
  Lead,
  Project,
} from '../types'

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? '/api'

function wait<T>(payload: T, delay = 280): Promise<T> {
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(payload), delay)
  })
}

export const api = {
  leads: {
    list: (): Promise<Lead[]> => wait([]),
    create: (lead: Lead): Promise<Lead> => wait(lead),
    update: (lead: Lead): Promise<Lead> => wait(lead),
    remove: (id: string): Promise<{ id: string }> => wait({ id }),
  },
  deals: {
    list: (): Promise<Deal[]> => wait([]),
    move: (id: string, stage: Deal['stage']): Promise<{ id: string; stage: string }> =>
      wait({ id, stage }),
  },
  appointments: {
    list: (): Promise<Appointment[]> => wait([]),
    create: (appointment: Appointment): Promise<Appointment> => wait(appointment),
  },
  projects: {
    list: (): Promise<Project[]> => wait([]),
    update: (project: Project): Promise<Project> => wait(project),
  },
  charges: {
    list: (): Promise<Charge[]> => wait([]),
    create: (charge: Charge): Promise<Charge> => wait(charge),
  },
}

export const endpoints = {
  leads: `${API_BASE_URL}/leads`,
  deals: `${API_BASE_URL}/deals`,
  appointments: `${API_BASE_URL}/appointments`,
  projects: `${API_BASE_URL}/projects`,
  charges: `${API_BASE_URL}/charges`,
  dashboard: `${API_BASE_URL}/dashboard`,
  agent: `${API_BASE_URL}/agent`,
}
