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

const REMEMBER_KEY = 'kingleads.remember-session'
type SessionMode = 'local' | 'session'

const fallbackStorage = new Map<string, string>()

function browserStorage(mode: SessionMode): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return mode === 'local' ? window.localStorage : window.sessionStorage
  } catch {
    return null
  }
}

function readRemember(): boolean {
  if (typeof window === 'undefined') return true
  try {
    return window.localStorage.getItem(REMEMBER_KEY) !== '0'
  } catch {
    return true
  }
}

/** Lido antes de criar o client, para que a primeira leitura já use o storage certo. */
let sessionMode: SessionMode = readRemember() ? 'local' : 'session'

/** Ao trocar a preferência, remove tokens antigos dos dois storages. */
function clearAuthTokens() {
  if (typeof window === 'undefined') return

  for (const store of [window.localStorage, window.sessionStorage]) {
    try {
      const keys: string[] = []
      for (let index = 0; index < store.length; index += 1) {
        const key = store.key(index)
        if (key && key.startsWith('sb-') && key.includes('auth-token')) keys.push(key)
      }
      keys.forEach((key) => store.removeItem(key))
    } catch {
      // Storage bloqueado (modo privado, por exemplo): segue com o fallback em memória.
    }
  }
}

/** "Lembrar de mim" usa localStorage; sem ele, sessionStorage (dura até fechar o navegador). */
export function setSessionPersistence(remember: boolean) {
  const nextMode: SessionMode = remember ? 'local' : 'session'
  if (nextMode !== sessionMode) clearAuthTokens()
  sessionMode = nextMode

  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0')
  } catch {
    // Preferência não persistida; o modo em memória continua válido nesta aba.
  }
}

export function isSessionPersistent() {
  return sessionMode === 'local'
}

const sessionStorageAdapter: SupportedStorage = {
  getItem: (key) => {
    const store = browserStorage(sessionMode)
    return store ? store.getItem(key) : fallbackStorage.get(key) ?? null
  },
  setItem: (key, value) => {
    const store = browserStorage(sessionMode)
    if (store) store.setItem(key, value)
    else fallbackStorage.set(key, value)
  },
  removeItem: (key) => {
    const store = browserStorage(sessionMode)
    if (store) store.removeItem(key)
    else fallbackStorage.delete(key)
  },
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url, publicKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        flowType: 'implicit',
        storage: sessionStorageAdapter,
      },
    })
  : null
