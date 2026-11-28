import { supabase } from '../lib/supabase'

export const COLLECTIONS = [
  'leads',
  'deals',
  'appointments',
  'projects',
  'charges',
  'activities',
  'notifications',
  'automations',
  'conversations',
  'agents',
] as const

export type Collection = (typeof COLLECTIONS)[number]
export type SettingKey = 'profile' | 'agent_settings'

type Identifiable = { id: string }

function assertClient() {
  if (!supabase) throw new Error('Supabase não está configurado.')
  return supabase
}

/** Erros de schema/permissão quase sempre significam migration não aplicada. */
function dbError(action: string, message: string) {
  const needsMigration = /does not exist|permission denied|schema cache/i.test(message)
  const hint = needsMigration
    ? ' Execute supabase/migrations/0001_initial_schema.sql no SQL Editor do Supabase.'
    : ''
  return new Error(`Erro ao ${action}: ${message}${hint}`)
}

export async function fetchCollection<T>(table: Collection): Promise<T[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from(table)
    .select('data')
    .order('created_at', { ascending: true })
  if (error) throw dbError(`carregar ${table}`, error.message)
  return (data ?? []).map((row) => row.data as T)
}

export async function upsertRecord<T extends Identifiable>(table: Collection, record: T) {
  const client = assertClient()
  const { error } = await client
    .from(table)
    .upsert({ id: record.id, data: record }, { onConflict: 'id' })
  if (error) throw dbError(`salvar em ${table}`, error.message)
}

export async function upsertRecords<T extends Identifiable>(table: Collection, records: T[]) {
  if (records.length === 0 || !supabase) return
  const client = assertClient()
  const { error } = await client
    .from(table)
    .upsert(
      records.map((record) => ({ id: record.id, data: record })),
      { onConflict: 'id' },
    )
  if (error) throw dbError(`salvar em ${table}`, error.message)
}

export async function deleteRecord(table: Collection, id: string) {
  const client = assertClient()
  const { error } = await client.from(table).delete().eq('id', id)
  if (error) throw dbError(`excluir de ${table}`, error.message)
}

export async function fetchSetting<T>(key: SettingKey): Promise<T | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('app_settings')
    .select('data')
    .eq('key', key)
    .maybeSingle()
  if (error) throw dbError(`carregar configuração ${key}`, error.message)
  return data ? (data.data as T) : null
}

export async function saveSetting<T>(key: SettingKey, value: T) {
  const client = assertClient()
  const { error } = await client
    .from('app_settings')
    .upsert({ key, data: value }, { onConflict: 'user_id,key' })
  if (error) throw dbError(`salvar configuração ${key}`, error.message)
}
