import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from '@/lib/next-router-compat'
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  LockKeyhole,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { isSessionPersistent, setSessionPersistence } from '../lib/supabase'
import { Button } from '../components/ui/Button'
import { Checkbox } from '../components/ui/Checkbox'
import { Input } from '../components/ui/Field'

interface AuthPageProps {
  mode: 'login' | 'signup'
}

/** Aceita apenas caminhos internos — evita redirecionamento aberto. */
function safeRedirect(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return '/'
  return value
}

const CURRENT_YEAR = new Date().getFullYear()

const highlights = [
  {
    icon: Sparkles,
    title: 'Do briefing à entrega',
    description: 'Clientes, tarefas, revisões e prazos com o progresso sempre visível.',
  },
  {
    icon: Zap,
    title: 'Comercial sem planilhas',
    description: 'Leads, propostas e negócios do primeiro contato ao fechamento.',
  },
  {
    icon: ShieldCheck,
    title: 'Um espaço só seu',
    description: 'Cada conta organiza seus próprios clientes com dados protegidos.',
  },
]

export function AuthPage({ mode }: AuthPageProps) {
  const isSignup = mode === 'signup'
  const { signIn, signUp, configured } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()

  const from = safeRedirect((location.state as { from?: unknown } | null)?.from)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirmationSent, setConfirmationSent] = useState(false)
  const [remember, setRemember] = useState(true)

  useEffect(() => {
    setRemember(isSessionPersistent())
  }, [])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Informe um e-mail válido.')
      return
    }
    if (password.length < 8) {
      setError('A senha deve ter pelo menos 8 caracteres.')
      return
    }
    if (!/(?=.*[A-Za-z])(?=.*\d)/.test(password)) {
      setError('Use pelo menos uma letra e um número na senha.')
      return
    }
    if (isSignup && password !== confirmPassword) {
      setError('As senhas não coincidem.')
      return
    }

    setSessionPersistence(remember)
    setBusy(true)
    if (isSignup) {
      const result = await signUp(email, password)
      setBusy(false)
      if (result.error) {
        setError(result.error)
        return
      }
      if (result.needsConfirmation) {
        setConfirmationSent(true)
        return
      }
    } else {
      const result = await signIn(email, password)
      setBusy(false)
      if (result.error) {
        setError(result.error)
        return
      }
    }
    navigate(from, { replace: true })
  }

  return (
    <div className="relative flex min-h-screen items-stretch bg-[color:var(--bg)]">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
        className="icon-btn icon-btn-ghost absolute right-4 top-4 z-10"
      >
        {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
      </button>

      {/* Painel de marca ------------------------------------------------ */}
      <aside className="relative hidden w-[46%] max-w-[620px] flex-col justify-between overflow-hidden border-r border-[color:var(--line)] bg-[image:var(--surface-grad)] p-12 shadow-[var(--shadow-in-sm)] lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[color:var(--accent-soft)] blur-3xl"
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="logo-mark">
              <Crown size={19} strokeWidth={2.2} />
            </span>
            <span className="brand-font text-[19px] text-ink">
              King<span className="text-[color:var(--accent-ink)]">Leads</span>
            </span>
          </div>
          <p className="mt-1.5 pl-[52px] text-[9px] font-semibold uppercase tracking-[0.19em] text-faint">
            CRM Suite
          </p>
        </div>

        <div className="relative max-w-[430px]">
          <p className="mb-3 text-[9px] font-semibold uppercase tracking-[0.18em] text-[color:var(--accent-ink)]">
            Feito para designers, devs e estúdios de tecnologia
          </p>
          <h1 className="text-[34px] font-semibold leading-[1.18] tracking-[-0.045em] text-ink">
            Seus clientes e projetos,{' '}
            <span className="text-[color:var(--accent-ink)]">do briefing à entrega.</span>
          </h1>
          <p className="mt-4 text-[13px] leading-relaxed text-muted">
            O KingLeads reúne design, desenvolvimento e serviços de tecnologia em um só lugar.
            Organize clientes, projetos, agenda, propostas e cobranças sem perder o foco no que
            você faz de melhor: criar.
          </p>

          <div className="mt-9 space-y-3">
            {highlights.map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <span className="grid h-9 w-9 flex-none place-items-center rounded-[10px] bg-[color:var(--surface-soft)] text-[color:var(--accent-ink)] shadow-[var(--shadow-in-sm)]">
                  <item.icon size={16} />
                </span>
                <div>
                  <p className="text-[11.5px] font-semibold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-[10px] text-muted">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-[9.5px] text-faint">
          © {CURRENT_YEAR} KingLeads. Todos os direitos reservados.
        </p>
      </aside>

      {/* Formulário ----------------------------------------------------- */}
      <main className="flex flex-1 items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="logo-mark">
              <Crown size={17} strokeWidth={2.2} />
            </span>
            <span className="brand-font text-[16px] text-ink">
              King<span className="text-[color:var(--accent-ink)]">Leads</span>
            </span>
          </div>

          {!configured ? (
            <div className="mb-5 rounded-[11px] border border-[color:var(--line-strong)] bg-[color:var(--warning-soft)] px-3.5 py-3 text-[10.5px] leading-relaxed text-ink">
              <strong>Configuração pendente.</strong> Preencha{' '}
              <code>NEXT_PUBLIC_SUPABASE_URL</code> e{' '}
              <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> no arquivo{' '}
              <code>.env</code> e reinicie o servidor para habilitar o acesso.
            </div>
          ) : null}

          {confirmationSent ? (
            <div className="card p-6 sm:p-7">
              <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-[color:var(--success-soft)] text-[color:var(--success-ink)]">
                <CheckCircle2 size={21} />
              </span>
              <h2 className="mt-5 text-[20px] font-semibold tracking-[-0.035em] text-ink">
                Confirme seu e-mail
              </h2>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                Enviamos um link de confirmação para <strong className="text-ink">{email}</strong>.
                Após confirmar, volte aqui para entrar na sua conta.
              </p>
              <Link to="/login" className="btn btn-accent btn-md mt-6 w-full justify-center">
                Ir para o login
              </Link>
            </div>
          ) : (
            <div className="card p-6 sm:p-7">
              <h2 className="text-[22px] font-semibold tracking-[-0.04em] text-ink">
                {isSignup ? 'Crie sua conta' : 'Bem-vindo de volta'}
              </h2>
              <p className="mt-1.5 text-[11.5px] text-muted">
                {isSignup
                  ? 'Crie sua conta e comece a organizar seus projetos hoje.'
                  : 'Entre para continuar no comando dos seus clientes e projetos.'}
              </p>

              <form className="mt-6 space-y-4" onSubmit={submit}>
                <Input
                  label="E-mail"
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="voce@empresa.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setError(null)
                  }}
                  required
                />
                <Input
                  label="Senha"
                  type="password"
                  name="password"
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  placeholder={isSignup ? 'Mínimo de 8 caracteres' : '••••••••'}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setError(null)
                  }}
                  required
                />
                {isSignup ? (
                  <Input
                    label="Confirmar senha"
                    type="password"
                    name="confirm-password"
                    autoComplete="new-password"
                    placeholder="Repita a senha"
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value)
                      setError(null)
                    }}
                    required
                  />
                ) : null}

                {!isSignup ? (
                  <Checkbox
                    checked={remember}
                    onChange={setRemember}
                    label="Lembrar de mim neste navegador"
                    labelClassName="text-[11px]"
                  />
                ) : null}

                {error ? (
                  <p
                    role="alert"
                    className="rounded-[9px] border border-[color:var(--line-strong)] bg-[color:var(--danger-soft)] px-3 py-2 text-[10.5px] font-medium text-[color:var(--danger-ink)]"
                  >
                    {error}
                  </p>
                ) : null}

                <Button
                  type="submit"
                  variant="accent"
                  size="lg"
                  loading={busy}
                  disabled={!configured}
                  className="w-full justify-center"
                >
                  {isSignup ? 'Criar conta' : 'Entrar'}
                  {!busy ? <ArrowRight size={15} /> : null}
                </Button>
              </form>

              <div className="mt-6 flex items-start gap-2 border-t border-[color:var(--line)] pt-5 text-[9.5px] leading-relaxed text-faint">
                <LockKeyhole size={12} className="mt-0.5 flex-none" />
                <span>
                  Com “Lembrar de mim”, você entra automaticamente ao reabrir o navegador; sem
                  essa opção, a sessão dura até ele ser fechado. Evite lembrar em computadores
                  compartilhados.
                </span>
              </div>
            </div>
          )}

          <p className="mt-5 text-center text-[11px] text-muted">
            {isSignup ? 'Já tem uma conta?' : 'Ainda não tem uma conta?'}{' '}
            <Link
              to={isSignup ? '/login' : '/cadastro'}
              state={isSignup ? undefined : { from }}
              className="font-semibold text-[color:var(--accent-ink)] hover:opacity-75"
            >
              {isSignup ? 'Entrar' : 'Cadastre-se'}
            </Link>
          </p>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[9.5px] text-faint">
            <Mail size={11} />
            <span>Cada conta tem seu próprio workspace, com dados protegidos individualmente.</span>
          </p>
        </div>
      </main>
    </div>
  )
}
