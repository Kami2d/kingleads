import { useEffect, useRef, useState } from 'react'
import { isSupabaseConfigured } from '../lib/supabase'
import {
  deleteRecord,
  fetchCollection,
  fetchSetting,
  saveSetting,
  upsertRecords,
  type Collection,
  type SettingKey,
} from '../services/supabaseData'

type ErrorReporter = (message: string | null) => void

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Erro desconhecido ao sincronizar.'

/**
 * Mantém uma coleção em memória e sincroniza inserções, edições e exclusões
 * com o Supabase. A UI continua responsiva porque a atualização é otimista.
 */
export function useSupabaseCollection<T extends { id: string }>(
  table: Collection,
  onError?: ErrorReporter,
) {
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const syncedRef = useRef<Map<string, string>>(new Map())
  const reportRef = useRef(onError)

  useEffect(() => {
    reportRef.current = onError
  }, [onError])

  useEffect(() => {
    let active = true
    fetchCollection<T>(table)
      .then((rows) => {
        if (!active) return
        setData(rows)
        syncedRef.current = new Map(rows.map((row) => [row.id, JSON.stringify(row)]))
        reportRef.current?.(null)
      })
      .catch((error) => {
        if (active) reportRef.current?.(errorMessage(error))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [table])

  // Serializa os lotes para preservar a ordem upsert -> delete entre edições.
  const pendingRef = useRef<Promise<void>>(Promise.resolve())

  useEffect(() => {
    if (loading || !isSupabaseConfigured) return

    const changed = data.filter(
      (item) => syncedRef.current.get(item.id) !== JSON.stringify(item),
    )
    const currentIds = new Set(data.map((item) => item.id))
    const removed = Array.from(syncedRef.current.keys()).filter((id) => !currentIds.has(id))

    if (changed.length === 0 && removed.length === 0) return

    // Guarda os valores antigos para desfazer o snapshot se a escrita falhar.
    const previous = new Map(
      removed.map((id) => [id, syncedRef.current.get(id)] as const),
    )
    changed.forEach((item) => syncedRef.current.set(item.id, JSON.stringify(item)))
    removed.forEach((id) => syncedRef.current.delete(id))

    const batch = pendingRef.current.then(() =>
      Promise.all([
        upsertRecords(table, changed),
        ...removed.map((id) => deleteRecord(table, id)),
      ]).then(() => undefined),
    )
    pendingRef.current = batch.catch(() => undefined)

    batch
      .then(() => reportRef.current?.(null))
      .catch((error) => {
        // Sem isso, uma falha silenciosa impediria o reenvio na próxima edição.
        changed.forEach((item) => {
          if (syncedRef.current.get(item.id) === JSON.stringify(item)) {
            syncedRef.current.delete(item.id)
          }
        })
        removed.forEach((id) => {
          const saved = previous.get(id)
          if (saved !== undefined && !data.some((item) => item.id === id)) {
            syncedRef.current.set(id, saved)
          }
        })
        reportRef.current?.(errorMessage(error))
      })
  }, [data, loading, table])

  return { data, setData, loading }
}

/** Configurações singleton (perfil, agente) sincronizadas com `app_settings`. */
export function useSupabaseSetting<T>(
  key: SettingKey,
  fallback: T,
  onError?: ErrorReporter,
) {
  const [value, setValue] = useState<T>(fallback)
  const [loading, setLoading] = useState(true)
  const syncedRef = useRef(JSON.stringify(fallback))
  const reportRef = useRef(onError)

  useEffect(() => {
    reportRef.current = onError
  }, [onError])

  useEffect(() => {
    let active = true
    fetchSetting<T>(key)
      .then((stored) => {
        if (!active) return
        const next = stored ?? fallback
        syncedRef.current = JSON.stringify(next)
        setValue(next)
        reportRef.current?.(null)
        if (stored === null && isSupabaseConfigured) {
          saveSetting(key, next).catch((error) => reportRef.current?.(errorMessage(error)))
        }
      })
      .catch((error) => {
        if (active) reportRef.current?.(errorMessage(error))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
    // `fallback` é estável por chave; evita recarregar a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  useEffect(() => {
    if (loading || !isSupabaseConfigured) return
    const serialized = JSON.stringify(value)
    if (syncedRef.current === serialized) return
    const previous = syncedRef.current
    syncedRef.current = serialized
    saveSetting(key, value)
      .then(() => reportRef.current?.(null))
      .catch((error) => {
        if (syncedRef.current === serialized) syncedRef.current = previous
        reportRef.current?.(errorMessage(error))
      })
  }, [value, loading, key])

  return { value, setValue, loading }
}
