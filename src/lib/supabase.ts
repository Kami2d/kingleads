import { createClient, type SupabaseClient, type SupportedStorage } from '@supabase/supabase-js'

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim()
const anonKey = (
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  ''
).trim()

const hasPlaceholder = (value: string) =>
  /SEU[-_ ]|SUA[-_ ]|SUBSTITUA|CHANGE_ME|EXAMPLE/i.test(value)

/** Aceita a anon key JWT legada ou a publishable key mais recente. */
const hasAnonKeyShape = (value: string) =>
  /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value) ||
  /^sb_publishable_[A-Za-z0-9_-]+$/.test(value)

export const isSupabaseConfigured = Boolean(
  url.startsWith('https://') &&
    hasAnonKeyShape(anonKey) &&
    !hasPlaceholder(url) &&
    !hasPlaceholder(anonKey),
)

/**
 * Storage 100% em memória. O Supabase Auth nunca grava sessão, token ou
 * code verifier em localStorage/sessionStorage. Na recarga do navegador o
 * usuário precisa entrar novamente — isso é intencional e evita que tokens
 * de acesso fiquem disponíveis para scripts de terceiros.
 */
const memoryStorage: SupportedStorage = (() => {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
    removeItem: (key: string) => {
      values.delete(key)
    },
  }
})()

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        flowType: 'implicit',
        storage: memoryStorage,
      },
    })
  : null
