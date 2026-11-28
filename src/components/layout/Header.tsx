import { useState } from 'react'
import { Link, useLocation, useNavigate } from '@/lib/next-router-compat'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell,
  Bug,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleUserRound,
  FolderKanban,
  LogOut,
  Menu,
  Moon,
  ReceiptText,
  Search,
  Settings,
  Sun,
  Users,
} from 'lucide-react'
import { SIDEBAR_ITEMS } from '../../data/catalog'
import { useTheme } from '../../contexts/ThemeContext'
import { useUi } from '../../contexts/UiContext'
import { useAppData } from '../../contexts/AppDataContext'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { useLogs } from '../../contexts/LogContext'
import { Avatar } from '../ui/Avatar'
import { IconButton } from '../ui/IconButton'
import { Dropdown, DropdownDivider, DropdownItem } from '../ui/Dropdown'
import { Modal } from '../ui/Modal'
import { relativeTime } from '../../utils/date'
import type { NotificationItem } from '../../types'
import { cn } from '../../utils/cn'

const pageLabels: Record<string, string> = {
  ...Object.fromEntries(SIDEBAR_ITEMS.map((item) => [item.to, item.label])),
  '/configuracoes': 'Configurações',
}

function NotificationIcon({ type }: { type: NotificationItem['type'] }) {
  const config = {
    lead: { icon: <Users size={14} />, color: 'var(--accent-ink)', bg: 'var(--accent-soft)' },
    agenda: {
      icon: <CalendarDays size={14} />,
      color: 'var(--violet-ink)',
      bg: 'var(--violet-soft)',
    },
    cobranca: {
      icon: <ReceiptText size={14} />,
      color: 'var(--warning-ink)',
      bg: 'var(--warning-soft)',
    },
    projeto: {
      icon: <FolderKanban size={14} />,
      color: 'var(--success-ink)',
      bg: 'var(--success-soft)',
    },
  }[type]

  return (
    <span
      className="grid h-8 w-8 flex-none place-items-center rounded-[8px]"
      style={{ background: config.bg, color: config.color }}
    >
      {config.icon}
    </span>
  )
}

export function Header() {
  const location = useLocation()
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const { setMobileSidebarOpen, setCommandOpen } = useUi()
  const { profile, notifications, markAllNotificationsRead, markNotificationRead } = useAppData()
  const { signOut } = useAuth()
  const { toast } = useToast()
  const { logs, clearLogs } = useLogs()
  const [logsOpen, setLogsOpen] = useState(false)

  const pageLabel = pageLabels[location.pathname] ?? 'Dashboard'
  const unreadCount = notifications.filter((item) => !item.read).length
  const errorLogCount = logs.filter((item) => item.level === 'error').length

  return (
    <header className="sticky top-0 z-30 border-b border-[color:var(--line)] bg-[color:var(--bg-glass)] backdrop-blur-2xl">
      <div className="mx-auto flex h-[64px] w-full max-w-[1560px] items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <button
          type="button"
          aria-label="Abrir menu"
          onClick={() => setMobileSidebarOpen(true)}
          className="icon-btn icon-btn-sm icon-btn-ghost lg:hidden"
        >
          <Menu size={18} />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5">
          <Link
            to="/"
            className="brand-font hidden text-[11px] text-faint transition-colors hover:text-muted sm:block"
          >
            KingLeads
          </Link>
          <ChevronRight size={12} className="hidden text-faint sm:block" />
          <span className="truncate text-[12px] font-semibold text-ink">{pageLabel}</span>
        </nav>

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="ml-auto hidden h-9 w-[290px] items-center gap-2 rounded-[9px] border border-transparent bg-[color:var(--bg)] px-3 text-[11.5px] text-[color:var(--text-3)] shadow-[var(--shadow-in-sm)] transition-colors hover:border-[color:var(--line-strong)] hover:text-muted xl:flex"
        >
          <Search size={14} />
          <span className="flex-1 text-left">Pesquisar em todo o workspace…</span>
          <span className="kbd">⌘K</span>
        </button>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2 xl:ml-2">
          <IconButton
            label="Pesquisar"
            size="sm"
            ghost
            onClick={() => setCommandOpen(true)}
            className="xl:hidden"
          >
            <Search size={17} />
          </IconButton>

          <IconButton
            label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
            size="sm"
            ghost
            onClick={toggleTheme}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={theme}
                initial={{ rotate: -35, opacity: 0, scale: 0.8 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 35, opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.18 }}
                className="grid place-items-center"
              >
                {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
              </motion.span>
            </AnimatePresence>
          </IconButton>

          <IconButton
            label="Eventos e erros"
            size="sm"
            ghost
            onClick={() => setLogsOpen(true)}
            className="relative"
          >
            <Bug size={17} />
            {errorLogCount > 0 ? (
              <span className="absolute right-[7px] top-[6px] grid h-[15px] min-w-[15px] place-items-center rounded-full bg-[color:var(--danger)] px-1 text-[8.5px] font-bold text-white">
                {errorLogCount > 99 ? '99+' : errorLogCount}
              </span>
            ) : null}
          </IconButton>

          <Dropdown
            triggerLabel="Notificações"
            triggerClassName="icon-btn icon-btn-sm icon-btn-ghost relative"
            panelClassName="w-[min(370px,calc(100vw-24px))] p-2"
            trigger={
              <>
                <Bell size={17} />
                {unreadCount > 0 ? (
                  <span className="absolute right-[7px] top-[6px] grid h-[15px] min-w-[15px] place-items-center rounded-full bg-[color:var(--accent)] px-1 text-[8.5px] font-bold text-white shadow-[0_2px_6px_var(--accent-shadow)]">
                    {unreadCount}
                  </span>
                ) : null}
              </>
            }
          >
            {(close) => (
              <div>
                <div className="flex items-center justify-between px-2 pb-2 pt-1">
                  <div>
                    <p className="text-[12px] font-semibold text-ink">Notificações</p>
                    <p className="text-[10px] text-muted">{unreadCount} não lidas</p>
                  </div>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-[10px] font-semibold text-[color:var(--accent-ink)] transition-opacity hover:opacity-75"
                  >
                    Marcar todas como lidas
                  </button>
                </div>
                <div className="max-h-[330px] overflow-y-auto pr-0.5">
                  {notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => markNotificationRead(item.id)}
                      className={cn(
                        'flex w-full items-start gap-2.5 rounded-[8px] px-2 py-2.5 text-left transition-colors hover:bg-[color:var(--hover)]',
                        !item.read && 'bg-[color:var(--surface-soft)]',
                      )}
                    >
                      <NotificationIcon type={item.type} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start gap-2">
                          <span className="min-w-0 flex-1 text-[11.5px] font-semibold leading-snug text-ink">
                            {item.title}
                          </span>
                          {!item.read ? (
                            <span className="mt-1 h-1.5 w-1.5 flex-none rounded-full bg-[color:var(--accent)]" />
                          ) : null}
                        </span>
                        <span className="mt-0.5 block text-[10.5px] leading-relaxed text-muted">
                          {item.description}
                        </span>
                        <span className="mt-1 block text-[9.5px] font-medium text-faint">
                          {relativeTime(item.time)}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
                <DropdownDivider />
                <button
                  type="button"
                  onClick={() => {
                    close()
                    toast({
                      title: 'Central de notificações',
                      description: 'Todas as notificações foram revisadas.',
                      tone: 'info',
                    })
                  }}
                  className="w-full rounded-[7px] py-1.5 text-center text-[10.5px] font-semibold text-muted transition-colors hover:text-ink"
                >
                  Ver histórico completo
                </button>
              </div>
            )}
          </Dropdown>

          <div className="mx-1 hidden h-6 w-px bg-[color:var(--line)] sm:block" />

          <Dropdown
            triggerLabel="Menu do perfil"
            triggerClassName="flex items-center gap-2 rounded-[9px] py-1 pl-1 pr-1.5 transition-colors hover:bg-[color:var(--hover)]"
            panelClassName="w-[252px]"
            trigger={
              <>
                <Avatar name={profile.name} size={30} />
                <span className="hidden min-w-0 text-left min-[460px]:block">
                  <span className="block max-w-[120px] truncate text-[11.5px] font-semibold leading-tight text-ink">
                    {profile.name}
                  </span>
                  <span className="mt-0.5 block max-w-[120px] truncate text-[9.5px] text-muted">
                    {profile.role}
                  </span>
                </span>
                <ChevronDown size={13} className="hidden text-faint min-[460px]:block" />
              </>
            }
          >
            {(close) => (
              <div>
                <div className="flex items-center gap-2.5 px-2 py-2">
                  <Avatar name={profile.name} size={36} />
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-ink">{profile.name}</p>
                    <p className="truncate text-[10px] text-muted">{profile.email}</p>
                  </div>
                </div>
                <DropdownDivider />
                <DropdownItem
                  icon={<CircleUserRound size={14} />}
                  onClick={() => {
                    close()
                    navigate('/configuracoes?tab=perfil')
                  }}
                >
                  Meu perfil
                </DropdownItem>
                <DropdownItem
                  icon={<Settings size={14} />}
                  onClick={() => {
                    close()
                    navigate('/configuracoes')
                  }}
                >
                  Configurações
                </DropdownItem>
                <DropdownItem
                  icon={theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
                  onClick={() => {
                    close()
                    toggleTheme()
                  }}
                >
                  {theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
                </DropdownItem>
                <DropdownDivider />
                <DropdownItem
                  icon={<LogOut size={14} />}
                  danger
                  onClick={() => {
                    close()
                    void signOut()
                  }}
                >
                  Sair da conta
                </DropdownItem>
              </div>
            )}
          </Dropdown>
        </div>
      </div>

      <Modal
        open={logsOpen}
        onClose={() => setLogsOpen(false)}
        title="Eventos e erros"
        description="Registro local de eventos, avisos e erros capturados no navegador."
        size="xl"
        footer={
          <>
            <span className="mr-auto text-[10.5px] text-muted">
              {logs.length} registro(s)
            </span>
            <button
              type="button"
              onClick={clearLogs}
              className="h-9 rounded-[9px] border border-[color:var(--line-strong)] px-3 text-[11px] font-semibold text-muted transition-colors hover:text-ink"
            >
              Limpar
            </button>
            <button
              type="button"
              onClick={() => setLogsOpen(false)}
              className="h-9 rounded-[9px] bg-[color:var(--accent-soft)] px-3 text-[11px] font-semibold text-[color:var(--accent-ink)]"
            >
              Fechar
            </button>
          </>
        }
        bodyClassName="max-h-[70vh]"
      >
        {logs.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-[color:var(--line-strong)] px-4 py-8 text-center">
            <p className="text-[12px] font-semibold text-ink">Nenhum evento registrado</p>
            <p className="mt-1 text-[11px] text-muted">
              Erros, avisos e rejeições capturados aparecerão aqui.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {logs.map((entry) => {
              const tone =
                entry.level === 'error'
                  ? 'bg-[color:var(--danger-soft)] text-[color:var(--danger-ink)]'
                  : entry.level === 'warn'
                    ? 'bg-[color:var(--warning-soft)] text-[color:var(--warning-ink)]'
                    : 'bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]'
              return (
                <div
                  key={entry.id}
                  className="rounded-[10px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        'rounded-[6px] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em]',
                        tone,
                      )}
                    >
                      {entry.level}
                    </span>
                    <span className="text-[9.5px] text-faint">
                      {new Date(entry.timestamp).toLocaleString('pt-BR')}
                    </span>
                    {entry.source ? (
                      <span className="truncate text-[9.5px] text-faint">{entry.source}</span>
                    ) : null}
                  </div>
                  <p className="mt-1.5 break-words text-[11px] font-medium text-ink">
                    {entry.message}
                  </p>
                  {entry.details && entry.details !== entry.message ? (
                    <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-[8px] bg-[color:var(--bg)] p-2 text-[9.5px] leading-relaxed text-muted shadow-[var(--shadow-in-sm)]">
                      {entry.details}
                    </pre>
                  ) : null}
                </div>
              )
            })}
          </div>
        )}
      </Modal>
    </header>
  )
}
