import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from '@/lib/next-router-compat'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowDown,
  ArrowUp,
  CalendarPlus,
  FolderKanban,
  Plus,
  ReceiptText,
  Search,
  SquareKanban,
  Users,
} from 'lucide-react'
import { SIDEBAR_ITEMS } from '../../data/catalog'
import { useAppData } from '../../contexts/AppDataContext'
import { useUi } from '../../contexts/UiContext'
import { NavIcon } from './navIcons'
import { cn } from '../../utils/cn'

type CommandGroup = 'Páginas' | 'Leads' | 'Projetos' | 'Ações'

interface CommandEntry {
  id: string
  label: string
  description: string
  group: CommandGroup
  to: string
  searchText: string
  icon: ReactNode
  state?: { leadId?: string; projectId?: string }
}

const groups: CommandGroup[] = ['Páginas', 'Leads', 'Projetos', 'Ações']

export function CommandPalette() {
  const { commandOpen, setCommandOpen } = useUi()
  const { leads, projects } = useAppData()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const entries = useMemo<CommandEntry[]>(() => {
    const pages: CommandEntry[] = SIDEBAR_ITEMS.map((item) => ({
      id: `page-${item.to}`,
      label: item.label,
      description: item.description,
      group: 'Páginas',
      to: item.to,
      searchText: `${item.label} ${item.description}`.toLowerCase(),
      icon: (
        <span className="grid h-7 w-7 place-items-center rounded-[7px] bg-[color:var(--bg)] text-[color:var(--accent-ink)] shadow-[var(--shadow-in-sm)]">
          <NavIcon to={item.to} size={14} />
        </span>
      ),
    }))

    const leadEntries: CommandEntry[] = leads.slice(0, 8).map((lead) => ({
      id: `lead-${lead.id}`,
      label: lead.name,
      description: `${lead.company} · ${lead.email}`,
      group: 'Leads',
      to: '/leads',
      searchText: `${lead.name} ${lead.company} ${lead.email}`.toLowerCase(),
      icon: (
        <span className="grid h-7 w-7 place-items-center rounded-[7px] bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]">
          <Users size={14} />
        </span>
      ),
      state: { leadId: lead.id },
    }))

    const projectEntries: CommandEntry[] = projects.slice(0, 6).map((project) => ({
      id: `project-${project.id}`,
      label: project.name,
      description: `${project.company} · ${project.progress}% concluído`,
      group: 'Projetos',
      to: '/projetos',
      searchText: `${project.name} ${project.company}`.toLowerCase(),
      icon: (
        <span className="grid h-7 w-7 place-items-center rounded-[7px] bg-[color:var(--violet-soft)] text-[color:var(--violet-ink)]">
          <FolderKanban size={14} />
        </span>
      ),
      state: { projectId: project.id },
    }))

    const actions: CommandEntry[] = [
      {
        id: 'action-lead',
        label: 'Adicionar novo lead',
        description: 'Cadastro rápido de oportunidade',
        group: 'Ações',
        to: '/leads?novo=1',
        searchText: 'adicionar novo lead cadastrar oportunidade',
        icon: (
          <span className="grid h-7 w-7 place-items-center rounded-[7px] bg-[color:var(--success-soft)] text-[color:var(--success-ink)]">
            <Plus size={14} />
          </span>
        ),
      },
      {
        id: 'action-deal',
        label: 'Criar novo negócio',
        description: 'Adicionar oportunidade ao pipeline',
        group: 'Ações',
        to: '/crm?novo=1',
        searchText: 'criar novo negocio deal pipeline oportunidade crm',
        icon: (
          <span className="grid h-7 w-7 place-items-center rounded-[7px] bg-[color:var(--violet-soft)] text-[color:var(--violet-ink)]">
            <SquareKanban size={14} />
          </span>
        ),
      },
      {
        id: 'action-appointment',
        label: 'Criar agendamento',
        description: 'Novo compromisso na agenda',
        group: 'Ações',
        to: '/agendamentos?novo=1',
        searchText: 'criar agendamento reuniao compromisso agenda',
        icon: (
          <span className="grid h-7 w-7 place-items-center rounded-[7px] bg-[color:var(--warning-soft)] text-[color:var(--warning-ink)]">
            <CalendarPlus size={14} />
          </span>
        ),
      },
      {
        id: 'action-charge',
        label: 'Criar cobrança',
        description: 'Emitir cobrança para um cliente',
        group: 'Ações',
        to: '/cobrancas?novo=1',
        searchText: 'criar cobranca boleto pix fatura financeiro',
        icon: (
          <span className="grid h-7 w-7 place-items-center rounded-[7px] bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]">
            <ReceiptText size={14} />
          </span>
        ),
      },
    ]

    return [...pages, ...leadEntries, ...projectEntries, ...actions]
  }, [leads, projects])

  const results = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) {
      const pages = entries.filter((entry) => entry.group === 'Páginas')
      const leads = entries.filter((entry) => entry.group === 'Leads').slice(0, 2)
      const projects = entries.filter((entry) => entry.group === 'Projetos').slice(0, 2)
      const actions = entries.filter((entry) => entry.group === 'Ações')
      return [...pages, ...leads, ...projects, ...actions]
    }
    return entries.filter((entry) => entry.searchText.includes(term)).slice(0, 16)
  }, [entries, query])

  useEffect(() => {
    if (!commandOpen) return
    setQuery('')
    setActiveIndex(0)
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCommandOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [commandOpen, setCommandOpen])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const run = (entry: CommandEntry) => {
    setCommandOpen(false)
    navigate(entry.to, entry.state ? { state: entry.state } : undefined)
  }

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((current) => (current + 1) % Math.max(results.length, 1))
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex(
        (current) => (current - 1 + Math.max(results.length, 1)) % Math.max(results.length, 1),
      )
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const entry = results[activeIndex]
      if (entry) run(entry)
    }
  }

  return createPortal(
    <AnimatePresence>
      {commandOpen ? (
        <div className="fixed inset-0 z-[120] flex items-start justify-center p-4 pt-[10vh] sm:pt-[13vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-0 bg-[color:var(--overlay)] backdrop-blur-[7px]"
            onClick={() => setCommandOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="relative w-full max-w-[620px] overflow-hidden rounded-[14px] border border-[color:var(--hairline)] bg-[image:var(--surface-grad)] shadow-[var(--shadow-lg)]"
          >
            <div className="flex items-center gap-3 px-4 py-3.5">
              <Search size={18} className="flex-none text-[color:var(--text-3)]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onInputKeyDown}
                placeholder="Pesquisar páginas, leads, projetos ou ações…"
                className="h-6 w-full bg-transparent text-[13px] font-medium text-ink outline-none placeholder:text-[color:var(--text-3)]"
                aria-label="Pesquisa global"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                className="kbd flex-none px-2"
              >
                ESC
              </button>
            </div>

            <div className="max-h-[54vh] overflow-y-auto border-t border-[color:var(--line)] p-2">
              {results.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className="text-[12.5px] font-semibold text-ink">Nenhum resultado</p>
                  <p className="mt-1 text-[11px] text-muted">
                    Tente buscar por um lead, empresa ou página.
                  </p>
                </div>
              ) : (
                groups.map((group) => {
                  const groupResults = results.filter((entry) => entry.group === group)
                  if (groupResults.length === 0) return null
                  return (
                    <div key={group} className="mb-1.5 last:mb-0">
                      <p className="px-2.5 pb-1 pt-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-faint">
                        {group}
                      </p>
                      {groupResults.map((entry) => {
                        const index = results.indexOf(entry)
                        const active = index === activeIndex
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onMouseEnter={() => setActiveIndex(index)}
                            onClick={() => run(entry)}
                            className={cn(
                              'flex w-full items-center gap-3 rounded-[8px] px-2.5 py-2 text-left transition-colors',
                              active
                                ? 'bg-[color:var(--accent-soft)]'
                                : 'hover:bg-[color:var(--hover)]',
                            )}
                          >
                            {entry.icon}
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[12px] font-semibold text-ink">
                                {entry.label}
                              </span>
                              <span className="mt-0.5 block truncate text-[10.5px] text-muted">
                                {entry.description}
                              </span>
                            </span>
                            {active ? (
                              <span className="text-[9.5px] font-medium text-[color:var(--accent-ink)]">
                                Abrir
                              </span>
                            ) : null}
                          </button>
                        )
                      })}
                    </div>
                  )
                })
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[color:var(--line)] px-4 py-2.5 text-[10px] text-faint">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <kbd className="kbd">
                    <ArrowUp size={10} />
                  </kbd>
                  <kbd className="kbd">
                    <ArrowDown size={10} />
                  </kbd>
                  navegar
                </span>
                <span className="flex items-center gap-1.5">
                  <kbd className="kbd px-1.5">↵</kbd>
                  abrir
                </span>
              </div>
              <span className="font-medium tracking-wide">KingLeads Search</span>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
