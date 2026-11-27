import { NavLink, useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  Crown,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  X,
} from 'lucide-react'
import { SIDEBAR_ITEMS } from '../../data/catalog'
import { Progress } from '../ui/Progress'
import { Badge } from '../ui/Badge'
import { NavIcon } from './navIcons'
import { cn } from '../../utils/cn'

interface SidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onCloseMobile: () => void
  onToggleCollapse: () => void
}

export function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
  onToggleCollapse,
}: SidebarProps) {
  const navigate = useNavigate()

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onCloseMobile}
        className={cn(
          'fixed inset-0 z-[39] bg-[color:var(--overlay)] backdrop-blur-[3px] transition-opacity duration-200 lg:hidden',
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />
      <aside
        aria-label="Navegação principal"
        className={cn('sidebar', mobileOpen && 'is-open')}
      >
        <div
          className={cn(
            'flex h-[72px] flex-none items-center gap-3 px-4',
            collapsed && 'justify-center px-2',
          )}
        >
          <NavLink
            to="/"
            onClick={onCloseMobile}
            aria-label="KingLeads — início"
            className="flex min-w-0 items-center gap-3"
          >
            <span className="logo-mark">
              <Crown size={18} strokeWidth={2.2} />
            </span>
            {!collapsed ? (
              <span className="min-w-0">
                <span className="block truncate text-[15.5px] font-semibold leading-none tracking-[-0.035em] text-ink">
                  King<span className="text-[color:var(--accent-ink)]">Leads</span>
                </span>
                <span className="mt-1.5 block text-[8.5px] font-semibold uppercase tracking-[0.19em] text-faint">
                  CRM Suite
                </span>
              </span>
            ) : null}
          </NavLink>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Fechar menu"
            className="icon-btn icon-btn-sm icon-btn-ghost ml-auto lg:hidden"
          >
            <X size={17} />
          </button>
        </div>

        <div className={cn('flex-1 px-3 pt-1', collapsed && 'px-2.5')}>
          {!collapsed ? (
            <p className="px-3 pb-2.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-faint">
              Workspace
            </p>
          ) : (
            <div className="mx-auto mb-3 h-px w-7 bg-[color:var(--line)]" />
          )}
          <nav className="flex flex-col gap-1.5">
            {SIDEBAR_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  cn(
                    'nav-item group',
                    isActive && 'is-active',
                    collapsed && 'justify-center px-0',
                  )
                }
              >
                <span className="nav-icon">
                  <NavIcon to={item.to} size={17} />
                </span>
                {!collapsed ? (
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                ) : (
                  <span className="nav-tooltip">{item.label}</span>
                )}
                {!collapsed ? <span className="nav-dot" /> : null}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className={cn('mt-auto flex-none px-3 pb-3 pt-4', collapsed && 'px-2.5')}>
          {!collapsed ? (
            <div className="mb-3 rounded-[12px] border border-[color:var(--hairline)] bg-[image:var(--surface-grad)] p-3.5 shadow-[var(--shadow-sm)]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink">
                    <Sparkles size={12} className="text-[color:var(--accent-ink)]" />
                    Plano Pro
                  </p>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                    8 de 10 usuários ativos
                  </p>
                </div>
                <Badge tone="success" dot className="px-1.5 text-[9px]">
                  80%
                </Badge>
              </div>
              <Progress value={80} height={5} className="mt-3" />
              <button
                type="button"
                onClick={() => {
                  onCloseMobile()
                  navigate('/configuracoes?tab=conta')
                }}
                className="mt-3 flex w-full items-center justify-between text-[10.5px] font-semibold text-muted transition-colors hover:text-ink"
              >
                Gerenciar plano
                <ChevronRight size={13} />
              </button>
            </div>
          ) : null}

          <div
            className={cn(
              'flex items-center',
              collapsed ? 'justify-center' : 'justify-between',
            )}
          >
            {!collapsed ? (
              <span className="px-1 text-[9px] font-medium tracking-wide text-faint">
                v1.0 · MVP
              </span>
            ) : null}
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
              title={collapsed ? 'Expandir menu' : 'Recolher menu'}
              className="icon-btn icon-btn-sm icon-btn-ghost hidden lg:grid"
            >
              {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
