import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

interface ActionResult {
  error: string | null
}

interface SignUpResult extends ActionResult {
  /** Cadastro criado, mas é necessário confirmar o e-mail antes de entrar. */
  needsConfirmation: boolean
}

interface AuthContextValue {
  session: Session | null
  user: Session['user'] | null
  loading: boolean
  configured: boolean
  signIn: (email: string, password: string) => Promise<ActionResult>
  signUp: (email: string, password: string) => Promise<SignUpResult>
  signOut: () => Promise<void>
  updatePassword: (password: string) => Promise<ActionResult>
  signOutOtherSessions: () => Promise<ActionResult>
}

const AuthContext = createContext<AuthContextValue | null>(null)

const notConfigured: ActionResult = { error: 'Supabase não está configurado.' }

/**
 * Traduz mensagens do Supabase Auth sem revelar se um e-mail está cadastrado.
 * Mensagens desconhecidas são exibidas como texto (nunca como HTML) pela UI.
 */
function friendlyError(message: string): string {
  const value = message.toLowerCase()

  if (value.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (value.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar.'
  if (value.includes('too many requests') || value.includes('rate limit')) {
    return 'Muitas tentativas. Aguarde alguns instantes e tente novamente.'
  }
  if (value.includes('password')) return 'A senha não atende aos requisitos de segurança.'
  if (value.includes('email')) return 'Não foi possível concluir. Confira seus dados e tente novamente.'

  return 'Não foi possível concluir a operação. Tente novamente.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(Boolean(supabase))

  useEffect(() => {
    if (!supabase) return

    let active = true
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      setLoading(false)
    })

    supabase.auth
      .getSession()
      .then(({ data: current }) => {
        if (!active) return
        setSession(current.session)
        setLoading(false)
      })
      .catch(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string): Promise<ActionResult> => {
    if (!supabase) return notConfigured
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    return { error: error ? friendlyError(error.message) : null }
  }, [])

  const signUp = useCallback(async (email: string, password: string): Promise<SignUpResult> => {
    if (!supabase) return { ...notConfigured, needsConfirmation: false }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { emailRedirectTo: window.location.origin },
    })
    if (error) return { error: friendlyError(error.message), needsConfirmation: false }
    return { error: null, needsConfirmation: !data.session }
  }, [])

  const signOut = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
  }, [])

  const updatePassword = useCallback(async (password: string): Promise<ActionResult> => {
    if (!supabase) return notConfigured
    const { error } = await supabase.auth.updateUser({ password })
    return { error: error ? friendlyError(error.message) : null }
  }, [])

  const signOutOtherSessions = useCallback(async (): Promise<ActionResult> => {
    if (!supabase) return notConfigured
    const { error } = await supabase.auth.signOut({ scope: 'others' })
    return { error: error ? friendlyError(error.message) : null }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      configured: isSupabaseConfigured && Boolean(supabase),
      signIn,
      signUp,
      signOut,
      updatePassword,
      signOutOtherSessions,
    }),
    [session, loading, signIn, signUp, signOut, updatePassword, signOutOtherSessions],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider')
  return context
}
