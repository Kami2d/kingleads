import { createClient, type SupabaseClient, type SupportedStorage } from '@supabase/supabase-js'

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim()
const publishableKey = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '').trim()
const legacyAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').trim()

const hasPlaceholder = (value: string) =>
  /SEU[-_ ]|SUA[-_ ]|SUBSTITUA|CHANGE_ME|EXAMPLE/i.test(value)

/** Aceita a publishable key mais recente ou a anon key JWT legada. */
const hasAnonKeyShape = (value: string) =>
  /^sb_publishable_[A-Za-z0-9_-]+$/.test(value) ||
  /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value)

const publicKey =
  [publishableKey, legacyAnonKey].find((value) => value && !hasPlaceholder(value)) ?? ''

export const isSupabaseConfigured = Boolean(
  url.startsWith('https://') && hasAnonKeyShape(publicKey) && !hasPlaceholder(url),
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
  ? createClient(url, publicKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        flowType: 'implicit',
        storage: memoryStorage,
      },
    })
  : null
