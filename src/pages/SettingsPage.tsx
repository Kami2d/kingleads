import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell,
  CalendarDays,
  Check,
  CircleCheck,
  CreditCard,
  Crown,
  Download,
  FolderKanban,
  Globe,
  KeyRound,
  Laptop,
  Languages,
  LockKeyhole,
  LogOut,
  Mail,
  MessageSquareText,
  Monitor,
  Moon,
  Palette,
  PanelLeftClose,
  ReceiptText,
  RefreshCw,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Trash,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react'
import type { Tone } from '../types'
import { useAppData } from '../contexts/AppDataContext'
import { useTheme } from '../contexts/ThemeContext'
import { useUi } from '../contexts/UiContext'
import { useToast } from '../contexts/ToastContext'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Avatar } from '../components/ui/Avatar'
import { Input, Select } from '../components/ui/Field'
import { Toggle } from '../components/ui/Toggle'
import { Progress } from '../components/ui/Progress'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { formatCurrency, formatNumber } from '../utils/format'
import { toDateInput } from '../utils/date'
import { cn } from '../utils/cn'

type SettingsTab = 'perfil' | 'aparencia' | 'notificacoes' | 'preferencias' | 'conta'

const tabs: Array<{
  id: SettingsTab
  label: string
  description: string
  icon: typeof UserRound
}> = [
  { id: 'perfil', label: 'Perfil', description: 'Dados pessoais', icon: UserRound },
  { id: 'aparencia', label: 'Aparência', description: 'Tema e interface', icon: Palette },
  {
    id: 'notificacoes',
    label: 'Notificações',
    description: 'Alertas e canais',
    icon: Bell,
  },
  {
    id: 'preferencias',
    label: 'Preferências',
    description: 'Região e formato',
    icon: SlidersHorizontal,
  },
  { id: 'conta', label: 'Conta', description: 'Plano e segurança', icon: ShieldCheck },
]

interface NotificationPrefs {
  lead: boolean
  agenda: boolean
  cobranca: boolean
  projeto: boolean
  resumo: boolean
  email: boolean
  push: boolean
  whatsapp: boolean
  digest: 'tempo_real' | 'diario' | 'semanal'
}

const defaultNotifications: NotificationPrefs = {
  lead: true,
  agenda: true,
  cobranca: true,
  projeto: true,
  resumo: true,
  email: true,
  push: true,
  whatsapp: false,
  digest: 'diario',
}

interface AppPrefs {
  language: string
  timezone: string
  currency: string
  dateFormat: string
  weekStart: string
  startPage: string
  perPage: string
}

const defaultPreferences: AppPrefs = {
  language: 'pt-BR',
  timezone: 'America/Sao_Paulo',
  currency: 'BRL',
  dateFormat: 'dd/MM/yyyy',
  weekStart: 'segunda',
  startPage: '/',
  perPage: '25',
}

const notificationRows: Array<{
  id: keyof Pick<NotificationPrefs, 'lead' | 'agenda' | 'cobranca' | 'projeto' | 'resumo'>
  title: string
  description: string
  icon: typeof Bell
  tone: Tone
}> = [
  {
    id: 'lead',
    title: 'Novos leads',
    description: 'Avise quando um lead entrar ou for qualificado pela IA.',
    icon: Users,
    tone: 'accent',
  },
  {
    id: 'agenda',
    title: 'Compromissos',
    description: 'Lembretes de reuniões e mudanças na agenda.',
    icon: CalendarDays,
    tone: 'violet',
  },
  {
    id: 'cobranca',
    title: 'Cobranças',
    description: 'Pagamentos recebidos, vencimentos e atrasos.',
    icon: ReceiptText,
    tone: 'warning',
  },
  {
    id: 'projeto',
    title: 'Projetos',
    description: 'Atualizações de progresso, tarefas e revisões.',
    icon: FolderKanban,
    tone: 'success',
  },
  {
    id: 'resumo',
    title: 'Resumo por e-mail',
    description: 'Um panorama da operação no fim de cada período.',
    icon: MessageSquareText,
    tone: 'neutral',
  },
]

interface SessionItem {
  id: string
  device: string
  location: string
  lastActive: string
  current: boolean
  icon: typeof Monitor
}

const initialSessions: SessionItem[] = [
  {
    id: 'sess_1',
    device: 'Chrome · Windows 11',
    location: 'São Paulo, BR',
    lastActive: 'Agora',
    current: true,
    icon: Laptop,
  },
  {
    id: 'sess_2',
    device: 'Safari · iPhone 15',
    location: 'São Paulo, BR',
    lastActive: 'há 2 horas',
    current: false,
    icon: Smartphone,
  },
  {
    id: 'sess_3',
    device: 'Edge · Windows 11',
    location: 'Campinas, BR',
    lastActive: 'ontem às 18:42',
    current: false,
    icon: Monitor,
  },
]

function ThemePreview({ mode }: { mode: 'light' | 'dark' }) {
  const light = mode === 'light'
  return (
    <div
      className="h-[88px] w-full overflow-hidden rounded-[8px] p-2"
      style={{
        background: light
          ? 'linear-gradient(145deg, #eef2f7, #e2e7ee)'
          : 'linear-gradient(145deg, #252a33, #1c2028)',
      }}
    >
      <div className="flex h-full gap-1.5">
        <div
          className="w-[23%] rounded-[4px]"
          style={{
            background: light ? '#e9edf2' : '#20242c',
            boxShadow: light
              ? '2px 2px 4px rgba(163,177,198,0.5), -1px -1px 2px #fff'
              : '2px 2px 4px rgba(0,0,0,0.4)',
          }}
        >
          <div className="mx-auto mt-1.5 h-1 w-4 rounded-full bg-[#5279c7]" />
          <div className="mx-auto mt-1.5 h-[3px] w-3 rounded-full" style={{ background: light ? '#c6cdd8' : '#3c424d' }} />
          <div className="mx-auto mt-1 h-[3px] w-3 rounded-full" style={{ background: light ? '#c6cdd8' : '#3c424d' }} />
        </div>
        <div className="flex-1">
          <div className="flex gap-1">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-3 flex-1 rounded-[3px]"
                style={{
                  background: light ? '#e9edf2' : '#20242c',
                  boxShadow: light
                    ? '1px 1px 3px rgba(163,177,198,0.45), -1px -1px 2px #fff'
                    : '1px 1px 3px rgba(0,0,0,0.36)',
                }}
              />
            ))}
          </div>
          <div
            className="mt-1 h-[38px] rounded-[4px]"
            style={{
              background: light ? '#e9edf2' : '#20242c',
              boxShadow: light
                ? '2px 2px 4px rgba(163,177,198,0.5), -1px -1px 2px #fff'
                : '2px 2px 4px rgba(0,0,0,0.4)',
            }}
          >
            <svg viewBox="0 0 100 30" className="h-full w-full p-1.5" preserveAspectRatio="none">
              <path
                d="M0 24 C 15 20, 22 12, 34 16 S 55 6, 68 11 S 86 4, 100 8"
                fill="none"
                stroke="#7898d4"
                strokeWidth="1.6"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  )
}

export function SettingsPage() {
  const { profile, updateProfile, leads, deals, projects, appointments, charges, activities } =
    useAppData()
  const { theme, setTheme } = useTheme()
  const { reduceMotion, setReduceMotion, sidebarCollapsed, setSidebarCollapsed } = useUi()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawTab = searchParams.get('tab') as SettingsTab | null
  const tab: SettingsTab = tabs.some((item) => item.id === rawTab) ? rawTab! : 'perfil'

  const setTab = (next: SettingsTab) => {
    const params = new URLSearchParams(searchParams)
    params.set('tab', next)
    setSearchParams(params, { replace: true })
  }

  /* Profile ------------------------------------------------------- */
  const [profileForm, setProfileForm] = useState(profile)
  const [profileError, setProfileError] = useState<string | null>(null)

  useEffect(() => {
    setProfileForm(profile)
  }, [profile])

  const profileDirty = useMemo(
    () => JSON.stringify(profileForm) !== JSON.stringify(profile),
    [profileForm, profile],
  )

  const saveProfile = () => {
    if (!profileForm.name.trim()) {
      setProfileError('Informe seu nome completo.')
      return
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(profileForm.email)) {
      setProfileError('Informe um e-mail válido.')
      return
    }
    setProfileError(null)
    updateProfile({
      ...profileForm,
      name: profileForm.name.trim(),
      email: profileForm.email.trim(),
    })
    toast({
      title: 'Perfil atualizado',
      description: 'Suas informações foram salvas com sucesso.',
      tone: 'success',
    })
  }

  /* Appearance ---------------------------------------------------- */
  const [animations, setAnimations] = useLocalStorage('kingleads:animations', true)
  const [compact, setCompact] = useLocalStorage('kingleads:compact', false)

  /* Notifications ------------------------------------------------- */
  const [notifications, setNotifications] = useLocalStorage<NotificationPrefs>(
    'kingleads:notification-prefs',
    defaultNotifications,
  )

  const patchNotifications = <K extends keyof NotificationPrefs>(
    key: K,
    value: NotificationPrefs[K],
  ) => setNotifications((current) => ({ ...current, [key]: value }))

  /* Preferences --------------------------------------------------- */
  const [prefs, setPrefs] = useLocalStorage<AppPrefs>(
    'kingleads:preferences',
    defaultPreferences,
  )

  const patchPrefs = <K extends keyof AppPrefs>(key: K, value: AppPrefs[K]) =>
    setPrefs((current) => ({ ...current, [key]: value }))

  const exportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      leads,
      deals,
      appointments,
      projects,
      charges,
      activities,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `kingleads-dados-${toDateInput(new Date())}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast({
      title: 'Dados exportados',
      description: 'O arquivo JSON foi gerado com todo o workspace.',
      tone: 'success',
    })
  }

  /* Account ------------------------------------------------------- */
  const [twoFactor, setTwoFactor] = useLocalStorage('kingleads:two-factor', false)
  const [sessions, setSessions] = useState<SessionItem[]>(initialSessions)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' })
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [confirmKind, setConfirmKind] = useState<'conta' | 'plano' | 'sessoes' | null>(null)

  const savePassword = () => {
    if (passwordForm.next.length < 8) {
      setPasswordError('A nova senha deve ter pelo menos 8 caracteres.')
      return
    }
    if (passwordForm.next !== passwordForm.confirm) {
      setPasswordError('As senhas não coincidem.')
      return
    }
    setPasswordError(null)
    setPasswordOpen(false)
    setPasswordForm({ current: '', next: '', confirm: '' })
    toast({
      title: 'Senha alterada',
      description: 'Use a nova senha no próximo acesso.',
      tone: 'success',
    })
  }

  const planUsage = 8
  const planLimit = 10
  const nextInvoice = formatCurrency(349)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Configurações"
        subtitle="Gerencie seu perfil, preferências da conta e a aparência do workspace."
        actions={
          <Badge tone="accent" dot>
            Plano {profile.plan}
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[224px_minmax(0,1fr)]">
        {/* Tab navigation --------------------------------------------- */}
        <aside className="card no-scrollbar flex gap-1 overflow-x-auto p-2 lg:sticky lg:top-[84px] lg:h-fit lg:flex-col">
          {tabs.map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  'relative flex flex-none items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left transition-colors duration-150 lg:w-full',
                  active ? 'text-ink' : 'text-muted hover:bg-[color:var(--hover)] hover:text-ink',
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="settings-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-[9px] bg-[color:var(--bg)] shadow-[var(--shadow-in-sm)]"
                  />
                ) : null}
                <span
                  className={cn(
                    'relative z-10 grid h-7 w-7 flex-none place-items-center rounded-[7px] transition-colors',
                    active
                      ? 'bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]'
                      : 'bg-[color:var(--surface-soft)] text-[color:var(--text-3)]',
                  )}
                >
                  <item.icon size={14} />
                </span>
                <span className="relative z-10 min-w-0">
                  <span className="block whitespace-nowrap text-[11.5px] font-semibold">
                    {item.label}
                  </span>
                  <span className="hidden text-[9px] text-faint lg:block">{item.description}</span>
                </span>
              </button>
            )
          })}

          <div className="relative z-10 mt-auto hidden rounded-[10px] bg-[color:var(--accent-soft)] p-3 lg:block">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold text-ink">
              <Sparkles size={11} className="text-[color:var(--accent-ink)]" />
              Precisa de ajuda?
            </p>
            <p className="mt-1 text-[9px] leading-relaxed text-muted">
              Nosso time responde em até 2 horas úteis.
            </p>
            <button
              type="button"
              onClick={() =>
                toast({
                  title: 'Central de ajuda',
                  description: 'Um especialista entrará em contato em breve.',
                  tone: 'info',
                })
              }
              className="mt-2 text-[9px] font-semibold text-[color:var(--accent-ink)] hover:opacity-75"
            >
              Falar com suporte →
            </button>
          </div>
        </aside>

        {/* Content ---------------------------------------------------- */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0"
          >
            {tab === 'perfil' ? (
              <div className="space-y-4">
                <section className="card overflow-hidden">
                  <div className="relative h-[92px] bg-[image:var(--surface-grad)]">
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 opacity-70"
                      style={{
                        background:
                          'radial-gradient(420px 140px at 18% 0%, var(--accent-soft), transparent 70%), radial-gradient(320px 120px at 88% 20%, var(--violet-soft), transparent 70%)',
                      }}
                    />
                  </div>
                  <div className="px-4 pb-4 sm:px-5">
                    <div className="-mt-8 flex flex-wrap items-end gap-3">
                      <div className="relative">
                        <Avatar name={profileForm.name || profile.name} size={72} className="ring-4 ring-[color:var(--bg)]" />
                        <span className="absolute bottom-0 right-0 grid h-5 w-5 place-items-center rounded-full border-2 border-[color:var(--bg)] bg-[color:var(--success)] text-white">
                          <Check size={10} strokeWidth={3} />
                        </span>
                      </div>
                      <div className="mb-1 min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold text-ink">
                          {profileForm.name || 'Seu nome'}
                        </p>
                        <p className="truncate text-[10.5px] text-muted">
                          {profileForm.role} · {profileForm.company}
                        </p>
                      </div>
                      <div className="mb-1 flex gap-2">
                        <Button
                          size="sm"
                          variant="soft"
                          onClick={() =>
                            toast({
                              title: 'Upload de foto',
                              description: 'Selecione uma imagem JPG ou PNG de até 2 MB.',
                              tone: 'info',
                            })
                          }
                        >
                          Alterar foto
                        </Button>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Input
                        label="Nome completo"
                        required
                        value={profileForm.name}
                        onChange={(event) => {
                          setProfileForm((current) => ({ ...current, name: event.target.value }))
                          setProfileError(null)
                        }}
                        error={profileError ?? undefined}
                      />
                      <Input
                        label="Cargo"
                        value={profileForm.role}
                        onChange={(event) =>
                          setProfileForm((current) => ({ ...current, role: event.target.value }))
                        }
                      />
                      <Input
                        label="E-mail"
                        type="email"
                        required
                        value={profileForm.email}
                        onChange={(event) => {
                          setProfileForm((current) => ({ ...current, email: event.target.value }))
                          setProfileError(null)
                        }}
                      />
                      <Input
                        label="Telefone"
                        value={profileForm.phone}
                        onChange={(event) =>
                          setProfileForm((current) => ({ ...current, phone: event.target.value }))
                        }
                      />
                      <Input
                        label="Empresa"
                        value={profileForm.company}
                        onChange={(event) =>
                          setProfileForm((current) => ({ ...current, company: event.target.value }))
                        }
                        containerClassName="sm:col-span-2"
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[color:var(--line)] pt-4">
                      <Button variant="accent" onClick={saveProfile} disabled={!profileDirty}>
                        Salvar alterações
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setProfileForm(profile)
                          setProfileError(null)
                        }}
                        disabled={!profileDirty}
                      >
                        Descartar
                      </Button>
                      <span className="ml-auto text-[9.5px] text-faint">
                        Perfil criado em 12 de março de 2024
                      </span>
                    </div>
                  </div>
                </section>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    { label: 'Leads ativos', value: formatNumber(leads.length), icon: Users, tone: 'accent' as Tone },
                    { label: 'Negócios no CRM', value: formatNumber(deals.length), icon: Wallet, tone: 'success' as Tone },
                    { label: 'Projetos em curso', value: formatNumber(projects.filter((item) => item.status !== 'concluido').length), icon: FolderKanban, tone: 'violet' as Tone },
                  ].map((stat) => (
                    <div key={stat.label} className="card-flat flex items-center gap-3 p-3.5">
                      <span
                        className="grid h-9 w-9 flex-none place-items-center rounded-[9px]"
                        style={{
                          color: `var(--${stat.tone}-ink)`,
                          backgroundColor: `var(--${stat.tone}-soft)`,
                        }}
                      >
                        <stat.icon size={15} />
                      </span>
                      <div>
                        <p className="text-[16px] font-semibold leading-none tabular-nums text-ink">
                          {stat.value}
                        </p>
                        <p className="mt-1 text-[9.5px] text-muted">{stat.label}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {tab === 'aparencia' ? (
              <div className="space-y-4">
                <section className="card p-4 sm:p-5">
                  <div className="flex items-center gap-2">
                    <Palette size={15} className="text-[color:var(--accent-ink)]" />
                    <h2 className="text-[13px] font-semibold text-ink">Tema da interface</h2>
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    Escolha o modo de exibição. Sua preferência fica salva neste dispositivo.
                  </p>

                  <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(['light', 'dark'] as const).map((mode) => {
                      const active = theme === mode
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setTheme(mode)}
                          aria-pressed={active}
                          className={cn(
                            'rounded-[12px] border p-2.5 text-left transition-all duration-200',
                            active
                              ? 'border-[color:var(--accent-border)] shadow-[0_0_0_3px_var(--accent-soft)]'
                              : 'border-[color:var(--line)] hover:border-[color:var(--line-strong)]',
                          )}
                        >
                          <ThemePreview mode={mode} />
                          <div className="mt-2.5 flex items-center gap-2 px-0.5 pb-0.5">
                            <span
                              className={cn(
                                'grid h-6 w-6 place-items-center rounded-[6px]',
                                mode === 'light'
                                  ? 'bg-[color:var(--warning-soft)] text-[color:var(--warning-ink)]'
                                  : 'bg-[color:var(--violet-soft)] text-[color:var(--violet-ink)]',
                              )}
                            >
                              {mode === 'light' ? <Sun size={13} /> : <Moon size={13} />}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-semibold text-ink">
                                {mode === 'light' ? 'Modo claro' : 'Modo escuro'}
                              </p>
                              <p className="text-[9px] text-muted">
                                {mode === 'light' ? 'Soft UI luminoso' : 'Conforto em baixa luz'}
                              </p>
                            </div>
                            <span
                              className={cn(
                                'grid h-4 w-4 place-items-center rounded-full border',
                                active
                                  ? 'border-[color:var(--accent)] bg-[color:var(--accent)] text-white'
                                  : 'border-[color:var(--line-strong)] text-transparent',
                              )}
                            >
                              <Check size={10} strokeWidth={3} />
                            </span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </section>

                <section className="card p-4 sm:p-5">
                  <h2 className="text-[13px] font-semibold text-ink">Interface</h2>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    Ajuste o comportamento visual do workspace.
                  </p>
                  <div className="mt-3 divide-y divide-[color:var(--line)]">
                    {[
                      {
                        icon: PanelLeftClose,
                        title: 'Menu lateral recolhido',
                        description: 'Ganhe mais espaço para tabelas e quadros.',
                        checked: sidebarCollapsed,
                        onChange: () => setSidebarCollapsed(!sidebarCollapsed),
                      },
                      {
                        icon: Sparkles,
                        title: 'Animações de interface',
                        description: 'Transições de página, gráficos e microinterações.',
                        checked: animations,
                        onChange: () => setAnimations(!animations),
                      },
                      {
                        icon: Settings2,
                        title: 'Modo compacto',
                        description: 'Reduz o espaçamento entre linhas e cards.',
                        checked: compact,
                        onChange: () => setCompact(!compact),
                      },
                      {
                        icon: Monitor,
                        title: 'Reduzir movimento',
                        description: 'Remove animações para maior conforto visual.',
                        checked: reduceMotion,
                        onChange: () => setReduceMotion(!reduceMotion),
                      },
                    ].map((row) => (
                      <div key={row.title} className="flex items-center gap-3 py-3 first:pt-1 last:pb-0">
                        <span className="grid h-8 w-8 flex-none place-items-center rounded-[8px] bg-[color:var(--bg)] text-[color:var(--text-2)] shadow-[var(--shadow-in-sm)]">
                          <row.icon size={14} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11.5px] font-semibold text-ink">{row.title}</p>
                          <p className="mt-0.5 text-[9.5px] text-muted">{row.description}</p>
                        </div>
                        <Toggle
                          checked={row.checked}
                          onChange={row.onChange}
                          label={row.title}
                        />
                      </div>
                    ))}
                  </div>
                </section>

                <div className="card-flat flex flex-wrap items-center gap-3 p-3.5">
                  <span className="grid h-8 w-8 flex-none place-items-center rounded-[8px] bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]">
                    <Sparkles size={14} />
                  </span>
                  <p className="min-w-0 flex-1 text-[9.5px] leading-relaxed text-muted">
                    O tema usa a paleta oficial do KingLeads: superfícies suaves, sombras duplas e
                    contraste confortável em qualquer tela.
                  </p>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setTheme('light')
                      setReduceMotion(false)
                      setSidebarCollapsed(false)
                      setAnimations(true)
                      setCompact(false)
                      toast({
                        title: 'Aparência restaurada',
                        description: 'O workspace voltou às configurações padrão.',
                        tone: 'success',
                      })
                    }}
                  >
                    <RefreshCw size={12} />
                    Restaurar
                  </Button>
                </div>
              </div>
            ) : null}

            {tab === 'notificacoes' ? (
              <div className="space-y-4">
                <section className="card p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-[13px] font-semibold text-ink">Alertas do workspace</h2>
                      <p className="mt-0.5 text-[10.5px] text-muted">
                        Escolha quais eventos merecem sua atenção.
                      </p>
                    </div>
                    <Badge tone="accent" dot>
                      {notificationRows.filter((row) => notifications[row.id]).length} tipos ativos
                    </Badge>
                  </div>

                  <div className="mt-3 divide-y divide-[color:var(--line)]">
                    {notificationRows.map((row) => (
                      <div key={row.id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-0">
                        <span
                          className="grid h-8 w-8 flex-none place-items-center rounded-[8px]"
                          style={{
                            color: `var(--${row.tone}-ink)`,
                            backgroundColor: `var(--${row.tone}-soft)`,
                          }}
                        >
                          <row.icon size={14} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11.5px] font-semibold text-ink">{row.title}</p>
                          <p className="mt-0.5 text-[9.5px] leading-relaxed text-muted">
                            {row.description}
                          </p>
                        </div>
                        <Toggle
                          checked={notifications[row.id]}
                          onChange={(checked) => patchNotifications(row.id, checked)}
                          label={row.title}
                        />
                      </div>
                    ))}
                  </div>
                </section>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  <section className="card p-4 sm:p-5">
                    <h2 className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                      <Mail size={14} className="text-[color:var(--accent-ink)]" />
                      Canais de entrega
                    </h2>
                    <p className="mt-0.5 text-[10.5px] text-muted">
                      Onde você prefere receber os avisos.
                    </p>
                    <div className="mt-3 space-y-2">
                      {[
                        { key: 'email' as const, label: 'E-mail', detail: profile.email, icon: Mail },
                        { key: 'push' as const, label: 'Push no navegador', detail: 'Neste dispositivo', icon: Monitor },
                        { key: 'whatsapp' as const, label: 'WhatsApp', detail: profile.phone, icon: MessageSquareText },
                      ].map((channel) => (
                        <div
                          key={channel.key}
                          className="flex items-center gap-3 rounded-[9px] bg-[color:var(--surface-soft)] px-3 py-2.5"
                        >
                          <span className="grid h-7 w-7 flex-none place-items-center rounded-[7px] bg-[color:var(--bg)] text-[color:var(--text-2)] shadow-[var(--shadow-in-sm)]">
                            <channel.icon size={13} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[10.5px] font-semibold text-ink">{channel.label}</p>
                            <p className="truncate text-[9px] text-muted">{channel.detail}</p>
                          </div>
                          <Toggle
                            checked={notifications[channel.key]}
                            onChange={(checked) => patchNotifications(channel.key, checked)}
                            label={`Notificações por ${channel.label}`}
                          />
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="card p-4 sm:p-5">
                    <h2 className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                      <Bell size={14} className="text-[color:var(--accent-ink)]" />
                      Frequência do resumo
                    </h2>
                    <p className="mt-0.5 text-[10.5px] text-muted">
                      Defina quando receber o panorama da operação.
                    </p>
                    <div className="mt-3 space-y-2">
                      {[
                        { value: 'tempo_real' as const, label: 'Tempo real', detail: 'Cada evento importante, na hora.' },
                        { value: 'diario' as const, label: 'Resumo diário', detail: 'Um e-mail ao fim do dia com os destaques.' },
                        { value: 'semanal' as const, label: 'Resumo semanal', detail: 'Toda segunda-feira pela manhã.' },
                      ].map((option) => {
                        const active = notifications.digest === option.value
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => patchNotifications('digest', option.value)}
                            className={cn(
                              'flex w-full items-start gap-2.5 rounded-[9px] border px-3 py-2.5 text-left transition-all',
                              active
                                ? 'border-[color:var(--accent-border)] bg-[color:var(--accent-soft)]'
                                : 'border-transparent bg-[color:var(--surface-soft)] hover:border-[color:var(--line-strong)]',
                            )}
                          >
                            <span
                              className={cn(
                                'mt-0.5 grid h-4 w-4 flex-none place-items-center rounded-full border',
                                active
                                  ? 'border-[color:var(--accent)] bg-[color:var(--accent)] text-white'
                                  : 'border-[color:var(--line-strong)] text-transparent',
                              )}
                            >
                              <Check size={10} strokeWidth={3} />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[10.5px] font-semibold text-ink">
                                {option.label}
                              </span>
                              <span className="mt-0.5 block text-[9px] leading-snug text-muted">
                                {option.detail}
                              </span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </section>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="accent"
                    onClick={() =>
                      toast({
                        title: 'Preferências salvas',
                        description: 'Suas notificações foram atualizadas.',
                        tone: 'success',
                      })
                    }
                  >
                    Salvar preferências
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setNotifications(defaultNotifications)
                      toast({
                        title: 'Padrões restaurados',
                        description: 'As notificações voltaram à configuração original.',
                        tone: 'info',
                      })
                    }}
                  >
                    Restaurar padrões
                  </Button>
                </div>
              </div>
            ) : null}

            {tab === 'preferencias' ? (
              <div className="space-y-4">
                <section className="card p-4 sm:p-5">
                  <div className="flex items-center gap-2">
                    <Globe size={15} className="text-[color:var(--accent-ink)]" />
                    <h2 className="text-[13px] font-semibold text-ink">Região e formato</h2>
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    Ajuste idioma, moeda e formatos de data usados no sistema.
                  </p>

                  <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Select
                      label="Idioma"
                      value={prefs.language}
                      onChange={(event) => patchPrefs('language', event.target.value)}
                      options={[
                        { value: 'pt-BR', label: 'Português (Brasil)' },
                        { value: 'en-US', label: 'English (US)' },
                        { value: 'es-ES', label: 'Español' },
                      ]}
                    />
                    <Select
                      label="Fuso horário"
                      value={prefs.timezone}
                      onChange={(event) => patchPrefs('timezone', event.target.value)}
                      options={[
                        { value: 'America/Sao_Paulo', label: 'Brasília (GMT-3)' },
                        { value: 'America/Manaus', label: 'Manaus (GMT-4)' },
                        { value: 'America/Recife', label: 'Recife (GMT-3)' },
                        { value: 'Europe/Lisbon', label: 'Lisboa (GMT+0)' },
                      ]}
                    />
                    <Select
                      label="Moeda"
                      value={prefs.currency}
                      onChange={(event) => patchPrefs('currency', event.target.value)}
                      options={[
                        { value: 'BRL', label: 'Real brasileiro (R$)' },
                        { value: 'USD', label: 'Dólar americano ($)' },
                        { value: 'EUR', label: 'Euro (€)' },
                      ]}
                    />
                    <Select
                      label="Formato de data"
                      value={prefs.dateFormat}
                      onChange={(event) => patchPrefs('dateFormat', event.target.value)}
                      options={[
                        { value: 'dd/MM/yyyy', label: '31/12/2026' },
                        { value: 'MM/dd/yyyy', label: '12/31/2026' },
                        { value: 'yyyy-MM-dd', label: '2026-12-31' },
                      ]}
                    />
                    <Select
                      label="Início da semana"
                      value={prefs.weekStart}
                      onChange={(event) => patchPrefs('weekStart', event.target.value)}
                      options={[
                        { value: 'segunda', label: 'Segunda-feira' },
                        { value: 'domingo', label: 'Domingo' },
                      ]}
                    />
                    <div>
                      <Select
                        label="Itens por página"
                        value={prefs.perPage}
                        onChange={(event) => patchPrefs('perPage', event.target.value)}
                        options={[
                          { value: '10', label: '10 itens' },
                          { value: '25', label: '25 itens' },
                          { value: '50', label: '50 itens' },
                          { value: '100', label: '100 itens' },
                        ]}
                      />
                    </div>
                  </div>
                </section>

                <section className="card p-4 sm:p-5">
                  <div className="flex items-center gap-2">
                    <Settings2 size={15} className="text-[color:var(--accent-ink)]" />
                    <h2 className="text-[13px] font-semibold text-ink">Comportamento do app</h2>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Select
                      label="Página inicial"
                      value={prefs.startPage}
                      onChange={(event) => patchPrefs('startPage', event.target.value)}
                      options={[
                        { value: '/', label: 'Dashboard' },
                        { value: '/leads', label: 'Leads' },
                        { value: '/crm', label: 'CRM' },
                        { value: '/agendamentos', label: 'Agendamentos' },
                        { value: '/projetos', label: 'Meus Projetos' },
                      ]}
                      hint="Aplicado ao abrir o KingLeads."
                    />
                    <div className="flex flex-col justify-end">
                      <div className="flex items-center justify-between gap-2 rounded-[9px] bg-[color:var(--surface-soft)] px-3 py-2.5">
                        <div className="min-w-0">
                          <p className="text-[10.5px] font-semibold text-ink">Backup automático</p>
                          <p className="text-[9px] text-muted">Uma cópia local por dia.</p>
                        </div>
                        <Toggle
                          checked
                          onChange={() =>
                            toast({
                              title: 'Backup automático',
                              description: 'O recurso é gerenciado pelo plano atual.',
                              tone: 'info',
                            })
                          }
                          label="Backup automático"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[color:var(--line)] pt-4">
                    <Button
                      variant="accent"
                      onClick={() =>
                        toast({
                          title: 'Preferências salvas',
                          description: 'Os formatos serão aplicados nos próximos carregamentos.',
                          tone: 'success',
                        })
                      }
                    >
                      Salvar preferências
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setPrefs(defaultPreferences)
                        toast({
                          title: 'Padrões restaurados',
                          description: 'As preferências regionais foram redefinidas.',
                          tone: 'info',
                        })
                      }}
                    >
                      Restaurar padrões
                    </Button>
                    <Button variant="soft" onClick={exportData} className="ml-auto">
                      <Download size={14} />
                      Exportar meus dados
                    </Button>
                  </div>
                </section>

                <div className="card-flat flex flex-wrap items-center gap-3 p-3.5">
                  <span className="grid h-8 w-8 flex-none place-items-center rounded-[8px] bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]">
                    <Languages size={14} />
                  </span>
                  <p className="min-w-0 flex-1 text-[9.5px] leading-relaxed text-muted">
                    Formatos regionais afetam valores, datas e a ordenação de nomes em todo o
                    workspace. Dados existentes não são alterados.
                  </p>
                  <Badge tone="neutral">pt-BR · BRL</Badge>
                </div>
              </div>
            ) : null}

            {tab === 'conta' ? (
              <div className="space-y-4">
                <section className="card relative overflow-hidden p-4 sm:p-5">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-16 -top-20 h-[220px] w-[220px] rounded-full opacity-70 blur-2xl"
                    style={{
                      background:
                        'radial-gradient(circle, var(--accent-soft), transparent 70%)',
                    }}
                  />
                  <div className="relative flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span
                        className="grid h-11 w-11 flex-none place-items-center rounded-[12px] text-white"
                        style={{
                          background: 'linear-gradient(145deg, #6b8fd7 0%, #4a6cb5 100%)',
                          boxShadow: '3px 5px 14px rgba(82,121,199,0.32)',
                        }}
                      >
                        <Crown size={20} />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-[15px] font-semibold text-ink">
                            Plano {profile.plan}
                          </h2>
                          <Badge tone="success" dot>
                            Ativo
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-[10.5px] text-muted">
                          Renovação em 12 de dezembro de 2026 · {nextInvoice}/mês
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() =>
                        toast({
                          title: 'Gerenciar assinatura',
                          description: 'Você será direcionado ao portal de cobrança.',
                          tone: 'info',
                        })
                      }
                    >
                      Gerenciar plano
                    </Button>
                  </div>

                  <div className="relative mt-4 rounded-[10px] bg-[color:var(--bg)] p-3.5 shadow-[var(--shadow-in-sm)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-medium text-muted">
                        Usuários ativos na equipe
                      </span>
                      <span className="text-[10.5px] font-semibold tabular-nums text-ink">
                        {planUsage} de {planLimit}
                      </span>
                    </div>
                    <Progress value={(planUsage / planLimit) * 100} tone="accent" height={6} className="mt-2" />
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[9px] text-faint">
                      <span>2 assentos disponíveis</span>
                      <span className="h-2.5 w-px bg-[color:var(--line)]" />
                      <span>Armazenamento: 4,2 GB de 10 GB</span>
                      <button
                        type="button"
                        onClick={() =>
                          toast({
                            title: 'Convite de equipe',
                            description: 'Envie o convite pelo menu de usuários.',
                            tone: 'info',
                          })
                        }
                        className="ml-auto font-semibold text-[color:var(--accent-ink)] hover:opacity-75"
                      >
                        Convidar pessoas →
                      </button>
                    </div>
                  </div>

                  <div className="relative mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {[
                      { label: 'Método de pagamento', value: 'Visa •••• 4242', icon: CreditCard },
                      { label: 'Próxima cobrança', value: nextInvoice, icon: ReceiptText },
                      { label: 'Nota fiscal', value: 'Automática por e-mail', icon: Mail },
                    ].map((item) => (
                      <div key={item.label} className="rounded-[9px] bg-[color:var(--surface-soft)] px-3 py-2.5">
                        <p className="flex items-center gap-1.5 text-[8.5px] font-medium uppercase tracking-[0.06em] text-faint">
                          <item.icon size={10} />
                          {item.label}
                        </p>
                        <p className="mt-1 truncate text-[10.5px] font-semibold text-ink">
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="card p-4 sm:p-5">
                  <h2 className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                    <ShieldCheck size={15} className="text-[color:var(--accent-ink)]" />
                    Segurança
                  </h2>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    Proteja o acesso à sua conta e ao workspace.
                  </p>

                  <div className="mt-3 divide-y divide-[color:var(--line)]">
                    <div className="flex items-center gap-3 py-3 first:pt-1">
                      <span className="grid h-8 w-8 flex-none place-items-center rounded-[8px] bg-[color:var(--bg)] text-[color:var(--text-2)] shadow-[var(--shadow-in-sm)]">
                        <LockKeyhole size={14} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11.5px] font-semibold text-ink">Senha</p>
                        <p className="mt-0.5 text-[9.5px] text-muted">
                          Última alteração há 42 dias
                        </p>
                      </div>
                      <Button size="sm" variant="soft" onClick={() => setPasswordOpen(true)}>
                        Alterar senha
                      </Button>
                    </div>

                    <div className="flex items-center gap-3 py-3">
                      <span className="grid h-8 w-8 flex-none place-items-center rounded-[8px] bg-[color:var(--bg)] text-[color:var(--text-2)] shadow-[var(--shadow-in-sm)]">
                        <KeyRound size={14} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink">
                          Verificação em duas etapas
                          {twoFactor ? (
                            <Badge tone="success" dot>
                              Ativa
                            </Badge>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-[9.5px] text-muted">
                          Código adicional enviado ao seu celular.
                        </p>
                      </div>
                      <Toggle
                        checked={twoFactor}
                        onChange={(checked) => {
                          setTwoFactor(checked)
                          toast({
                            title: checked ? '2FA ativada' : '2FA desativada',
                            description: checked
                              ? 'Guarde os códigos de recuperação em local seguro.'
                              : 'Sua conta ficará protegida apenas pela senha.',
                            tone: checked ? 'success' : 'info',
                          })
                        }}
                        label="Verificação em duas etapas"
                      />
                    </div>

                    <div className="py-3 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[11.5px] font-semibold text-ink">Sessões ativas</p>
                          <p className="mt-0.5 text-[9.5px] text-muted">
                            {sessions.length} dispositivos conectados
                          </p>
                        </div>
                        {sessions.length > 1 ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmKind('sessoes')}
                          >
                            <LogOut size={12} />
                            Encerrar outras
                          </Button>
                        ) : null}
                      </div>
                      <div className="mt-2 space-y-2">
                        {sessions.map((session) => (
                          <div
                            key={session.id}
                            className="flex items-center gap-2.5 rounded-[9px] bg-[color:var(--surface-soft)] px-3 py-2"
                          >
                            <span className="grid h-7 w-7 flex-none place-items-center rounded-[7px] bg-[color:var(--bg)] text-[color:var(--text-2)] shadow-[var(--shadow-in-sm)]">
                              <session.icon size={13} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="flex items-center gap-1.5 text-[10px] font-semibold text-ink">
                                {session.device}
                                {session.current ? (
                                  <span className="rounded-[4px] bg-[color:var(--success-soft)] px-1 text-[7.5px] font-bold uppercase tracking-wide text-[color:var(--success-ink)]">
                                    atual
                                  </span>
                                ) : null}
                              </p>
                              <p className="truncate text-[8.5px] text-muted">
                                {session.location} · {session.lastActive}
                              </p>
                            </div>
                            {!session.current ? (
                              <button
                                type="button"
                                aria-label={`Encerrar sessão ${session.device}`}
                                onClick={() => {
                                  setSessions((current) =>
                                    current.filter((item) => item.id !== session.id),
                                  )
                                  toast({
                                    title: 'Sessão encerrada',
                                    description: session.device,
                                    tone: 'success',
                                  })
                                }}
                                className="text-[9px] font-semibold text-[color:var(--danger-ink)] hover:opacity-75"
                              >
                                Encerrar
                              </button>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                <section className="card border border-[color:var(--danger-soft)] p-4 sm:p-5">
                  <h2 className="flex items-center gap-2 text-[13px] font-semibold text-[color:var(--danger-ink)]">
                    <Trash size={15} />
                    Zona de risco
                  </h2>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                    Estas ações são permanentes e afetam todos os usuários do workspace. Tenha
                    certeza antes de continuar.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="soft" onClick={() => setConfirmKind('plano')}>
                      Cancelar assinatura
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setConfirmKind('conta')}>
                      <Trash size={12} />
                      Excluir conta
                    </Button>
                  </div>
                </section>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      <Modal
        open={passwordOpen}
        onClose={() => {
          setPasswordOpen(false)
          setPasswordError(null)
        }}
        title="Alterar senha"
        description="Use uma senha forte com pelo menos 8 caracteres."
        size="sm"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setPasswordOpen(false)
                setPasswordError(null)
              }}
            >
              Cancelar
            </Button>
            <Button variant="accent" onClick={savePassword}>
              Salvar senha
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input
            label="Senha atual"
            type="password"
            value={passwordForm.current}
            onChange={(event) => {
              setPasswordForm((current) => ({ ...current, current: event.target.value }))
              setPasswordError(null)
            }}
            placeholder="••••••••"
          />
          <Input
            label="Nova senha"
            type="password"
            value={passwordForm.next}
            onChange={(event) => {
              setPasswordForm((current) => ({ ...current, next: event.target.value }))
              setPasswordError(null)
            }}
            placeholder="Mínimo de 8 caracteres"
            error={passwordError ?? undefined}
          />
          <Input
            label="Confirmar nova senha"
            type="password"
            value={passwordForm.confirm}
            onChange={(event) => {
              setPasswordForm((current) => ({ ...current, confirm: event.target.value }))
              setPasswordError(null)
            }}
            placeholder="Repita a nova senha"
          />
          <div className="flex items-center gap-1.5 rounded-[8px] bg-[color:var(--success-soft)] px-2.5 py-2 text-[9px] font-medium text-[color:var(--success-ink)]">
            <CircleCheck size={11} />
            Dica: combine letras, números e um símbolo.
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmKind === 'sessoes'}
        title="Encerrar outras sessões"
        description="Todos os outros dispositivos serão desconectados imediatamente. Você continuará conectado neste navegador."
        confirmLabel="Encerrar sessões"
        onClose={() => setConfirmKind(null)}
        onConfirm={() => {
          setSessions((current) => current.filter((session) => session.current))
          toast({
            title: 'Sessões encerradas',
            description: 'Somente este dispositivo permanece conectado.',
            tone: 'success',
          })
          setConfirmKind(null)
        }}
      />

      <ConfirmDialog
        open={confirmKind === 'plano'}
        title="Cancelar assinatura"
        description="O plano Pro será cancelado ao fim do período atual. Seus dados permanecem disponíveis para exportação por 30 dias."
        confirmLabel="Cancelar plano"
        onClose={() => setConfirmKind(null)}
        onConfirm={() => {
          toast({
            title: 'Solicitação registrada',
            description: 'Nosso time entrará em contato para confirmar o cancelamento.',
            tone: 'info',
          })
          setConfirmKind(null)
        }}
      />

      <ConfirmDialog
        open={confirmKind === 'conta'}
        title="Excluir conta"
        description="Esta ação remove permanentemente todos os leads, negócios, projetos e cobranças. Não é possível desfazer."
        confirmLabel="Excluir permanentemente"
        onClose={() => setConfirmKind(null)}
        onConfirm={() => {
          toast({
            title: 'Exclusão solicitada',
            description: 'Ambiente de demonstração — nenhum dado real foi removido.',
            tone: 'info',
          })
          setConfirmKind(null)
        }}
      />
    </div>
  )
}
