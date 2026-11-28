import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from '@/lib/next-router-compat'
import {
  CalendarDays,
  CircleCheck,
  Clock3,
  Ellipsis,
  Eye,
  FolderKanban,
  Globe2,
  LayoutGrid,
  List,
  ListChecks,
  Pencil,
  Plus,
  Trash,
  Wallet,
} from 'lucide-react'
import type { Project, ProjectStatus, Tone } from '../types'
import {
  PROJECT_STATUS_META,
  PROJECT_STATUS_OPTIONS,
  TONE_STYLES,
} from '../data/catalog'
import { useAppData } from '../contexts/AppDataContext'
import { useToast } from '../contexts/ToastContext'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Avatar } from '../components/ui/Avatar'
import { SearchField } from '../components/ui/SearchField'
import { Select } from '../components/ui/Field'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { Dropdown, DropdownItem } from '../components/ui/Dropdown'
import { Progress } from '../components/ui/Progress'
import { EmptyState } from '../components/ui/EmptyState'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { ProjectDrawer } from './projects/ProjectDrawer'
import { ProjectFormModal } from './projects/ProjectFormModal'
import { normalizeSiteUrl } from '../data/projectMedia'
import { removeProjectFiles } from '../services/projectFiles'
import { formatCurrency, formatCurrencyShort } from '../utils/format'
import { daysBetween, formatShortDate, startOfDay } from '../utils/date'
import { cn } from '../utils/cn'

type ViewMode = 'cards' | 'list'
type SortMode = 'prazo' | 'valor' | 'progresso' | 'nome'

const OPEN_STATUSES: ProjectStatus[] = ['planejamento', 'andamento', 'aguardando', 'revisao']

export function ProjectsPage() {
  const { projects, deleteProject, owners } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  const [view, setView] = useState<ViewMode>('cards')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'todos' | ProjectStatus>('todos')
  const [ownerFilter, setOwnerFilter] = useState('todos')
  const [sort, setSort] = useState<SortMode>('prazo')

  const [formOpen, setFormOpen] = useState(false)
  const [formProject, setFormProject] = useState<Project | null>(null)
  const [drawerId, setDrawerId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)

  useEffect(() => {
    if (searchParams.get('novo') === '1') {
      setFormProject(null)
      setFormOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('novo')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  useEffect(() => {
    const state = location.state as { projectId?: string } | null
    if (state?.projectId) {
      setDrawerId(state.projectId)
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.state, location.pathname, navigate])

  const stats = useMemo(() => {
    const active = projects.filter((project) => OPEN_STATUSES.includes(project.status))
    const review = projects.filter(
      (project) => project.status === 'revisao' || project.status === 'aguardando',
    )
    const done = projects.filter((project) => project.status === 'concluido')
    const activeValue = active.reduce((sum, project) => sum + project.value, 0)
    const overdue = active.filter(
      (project) => daysBetween(startOfDay(new Date()), startOfDay(new Date(project.dueDate))) < 0,
    ).length
    return { active, review, done, activeValue, overdue }
  }, [projects])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    const items = projects.filter((project) => {
      const matchesTerm =
        !term ||
        `${project.name} ${project.company} ${project.client} ${project.description}`
          .toLowerCase()
          .includes(term)
      const matchesStatus = statusFilter === 'todos' || project.status === statusFilter
      const matchesOwner = ownerFilter === 'todos' || project.owner === ownerFilter
      return matchesTerm && matchesStatus && matchesOwner
    })

    return [...items].sort((a, b) => {
      if (sort === 'valor') return b.value - a.value
      if (sort === 'progresso') return b.progress - a.progress
      if (sort === 'nome') return a.name.localeCompare(b.name, 'pt-BR')
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    })
  }, [projects, query, statusFilter, ownerFilter, sort])

  const drawerProject = projects.find((project) => project.id === drawerId) ?? null
  const hasFilters =
    query.trim().length > 0 || statusFilter !== 'todos' || ownerFilter !== 'todos'

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('todos')
    setOwnerFilter('todos')
  }

  const openNew = () => {
    setFormProject(null)
    setFormOpen(true)
  }

  const openEdit = (project: Project) => {
    setFormProject(project)
    setFormOpen(true)
  }

  const statsCards: Array<{
    label: string
    value: string
    helper: string
    icon: typeof FolderKanban
    tone: Tone
  }> = [
    {
      label: 'Projetos ativos',
      value: String(stats.active.length),
      helper: `${formatCurrencyShort(stats.activeValue)} em andamento`,
      icon: FolderKanban,
      tone: 'accent',
    },
    {
      label: 'Em revisão ou espera',
      value: String(stats.review.length),
      helper: 'Aguardando validação',
      icon: Clock3,
      tone: 'warning',
    },
    {
      label: 'Entregas concluídas',
      value: String(stats.done.length),
      helper: `${projects.length} projetos no portfólio`,
      icon: CircleCheck,
      tone: 'success',
    },
    {
      label: 'Prazos críticos',
      value: String(stats.overdue),
      helper: stats.overdue === 0 ? 'Tudo dentro do prazo' : 'Entregas em atraso',
      icon: CalendarDays,
      tone: stats.overdue > 0 ? 'danger' : 'violet',
    },
  ]

  const renderCards = () => (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
      {filtered.map((project) => {
        const meta = PROJECT_STATUS_META[project.status]
        const styles = TONE_STYLES[meta.tone]
        const siteUrl = project.siteUrl ? normalizeSiteUrl(project.siteUrl) : null
        const doneTasks = project.tasks.filter((task) => task.done).length
        const daysLeft = daysBetween(
          startOfDay(new Date()),
          startOfDay(new Date(project.dueDate)),
        )
        return (
          <article
            key={project.id}
            onClick={() => setDrawerId(project.id)}
            className="card card-hover group relative cursor-pointer overflow-hidden p-4"
          >
            <span
              className="absolute inset-y-3 left-0 w-[3px] rounded-r-full"
              style={{ background: styles.color }}
            />
            <div className="flex items-start gap-2.5">
              <span
                className="grid h-10 w-10 flex-none place-items-center rounded-[10px]"
                style={{ color: styles.color, backgroundColor: styles.bg }}
              >
                <FolderKanban size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-semibold text-ink">{project.name}</p>
                <p className="truncate text-[10px] text-muted">{project.company}</p>
              </div>
              <div onClick={(event) => event.stopPropagation()}>
                <Dropdown
                  triggerLabel={`Ações de ${project.name}`}
                  triggerClassName="icon-btn icon-btn-sm icon-btn-ghost"
                  panelClassName="w-[168px]"
                  trigger={<Ellipsis size={15} />}
                >
                  {(close) => (
                    <>
                      <DropdownItem
                        icon={<Eye size={14} />}
                        onClick={() => {
                          close()
                          setDrawerId(project.id)
                        }}
                      >
                        Ver detalhes
                      </DropdownItem>
                      <DropdownItem
                        icon={<Pencil size={14} />}
                        onClick={() => {
                          close()
                          openEdit(project)
                        }}
                      >
                        Editar projeto
                      </DropdownItem>
                      <DropdownItem
                        icon={<Trash size={14} />}
                        danger
                        onClick={() => {
                          close()
                          setDeleteTarget(project)
                        }}
                      >
                        Excluir
                      </DropdownItem>
                    </>
                  )}
                </Dropdown>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <Badge tone={meta.tone} dot>
                {meta.label}
              </Badge>
              {siteUrl ? (
                <a
                  href={siteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(event) => event.stopPropagation()}
                  className="flex items-center gap-1 text-[9.5px] font-semibold text-[color:var(--accent-ink)] hover:opacity-75"
                  title="Abrir site do projeto"
                >
                  <Globe2 size={10} />
                  Site
                </a>
              ) : null}
              <span
                className={cn(
                  'ml-auto flex items-center gap-1 text-[9.5px] font-medium',
                  daysLeft < 0
                    ? 'text-[color:var(--danger-ink)]'
                    : daysLeft <= 7
                      ? 'text-[color:var(--warning-ink)]'
                      : 'text-faint',
                )}
              >
                <CalendarDays size={10} />
                {daysLeft < 0
                  ? `${Math.abs(daysLeft)}d em atraso`
                  : daysLeft === 0
                    ? 'Entrega hoje'
                    : `${daysLeft}d restantes`}
              </span>
            </div>

            <p className="mt-3 line-clamp-2 min-h-[30px] text-[10.5px] leading-relaxed text-muted">
              {project.description}
            </p>

            <div className="mt-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[9px] font-medium uppercase tracking-[0.08em] text-faint">
                  Progresso
                </span>
                <span className="text-[10.5px] font-semibold tabular-nums text-ink">
                  {project.progress}%
                </span>
              </div>
              <Progress value={project.progress} tone={meta.tone} height={6} />
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 rounded-[9px] bg-[color:var(--surface-soft)] px-3 py-2">
              <span className="flex items-center gap-1.5 text-[9.5px] text-muted">
                <ListChecks size={11} />
                {doneTasks}/{project.tasks.length} tarefas
              </span>
              <span className="flex items-center gap-1.5 text-[10.5px] font-semibold tabular-nums text-ink">
                <Wallet size={11} className="text-faint" />
                {formatCurrency(project.value, true)}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2 border-t border-[color:var(--line)] pt-2.5">
              <Avatar name={project.owner} size={20} />
              <span className="min-w-0 flex-1 truncate text-[9.5px] text-muted">
                {project.owner}
              </span>
              <span className="flex-none text-[9px] text-faint">
                Entrega {formatShortDate(project.dueDate)}
              </span>
            </div>
          </article>
        )
      })}
    </div>
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Meus Projetos"
        subtitle="Acompanhe entregas, prazos e o progresso de cada projeto em um só lugar."
        actions={
          <>
            <SegmentedControl
              options={[
                { value: 'cards', label: 'Cards', icon: <LayoutGrid size={13} /> },
                { value: 'list', label: 'Lista', icon: <List size={13} /> },
              ]}
              value={view}
              onChange={setView}
              ariaLabel="Modo de visualização dos projetos"
            />
            <Button variant="accent" onClick={openNew}>
              <Plus size={15} />
              Novo projeto
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {statsCards.map((item) => (
          <div key={item.label} className="card-flat flex items-center gap-3 p-3.5">
            <span
              className="grid h-9 w-9 flex-none place-items-center rounded-[9px]"
              style={{
                color: `var(--${item.tone}-ink)`,
                backgroundColor: `var(--${item.tone}-soft)`,
              }}
            >
              <item.icon size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-[17px] font-semibold leading-none tabular-nums text-ink">
                {item.value}
              </p>
              <p className="mt-1 truncate text-[9.5px] font-medium text-muted">{item.label}</p>
              <p className="mt-0.5 hidden truncate text-[8.5px] text-faint sm:block">
                {item.helper}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Buscar projeto, empresa ou contato…"
            className="lg:max-w-[330px]"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as 'todos' | ProjectStatus)
              }
              options={[{ value: 'todos', label: 'Todos os status' }, ...PROJECT_STATUS_OPTIONS]}
              containerClassName="w-[168px]"
              aria-label="Filtrar por status"
            />
            <Select
              value={ownerFilter}
              onChange={(event) => setOwnerFilter(event.target.value)}
              options={[
                { value: 'todos', label: 'Todos os responsáveis' },
                ...owners.map((owner) => ({ value: owner, label: owner })),
              ]}
              containerClassName="w-[172px]"
              aria-label="Filtrar por responsável"
            />
            <Select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortMode)}
              options={[
                { value: 'prazo', label: 'Prazo mais próximo' },
                { value: 'valor', label: 'Maior valor' },
                { value: 'progresso', label: 'Maior progresso' },
                { value: 'nome', label: 'Nome A–Z' },
              ]}
              containerClassName="w-[168px]"
              aria-label="Ordenar projetos"
            />
          </div>
          <div className="flex items-center gap-2 lg:ml-auto">
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[10px] font-semibold text-muted transition-colors hover:text-ink"
              >
                Limpar filtros
              </button>
            ) : null}
            <span className="text-[10px] text-muted">
              <span className="font-semibold text-ink">{filtered.length}</span> de{' '}
              {projects.length} projetos
            </span>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<FolderKanban size={22} />}
            title={projects.length === 0 ? 'Nenhum projeto cadastrado' : 'Nenhum projeto encontrado'}
            description={
              projects.length === 0
                ? 'Crie seu primeiro projeto para acompanhar entregas e prazos.'
                : 'Tente ajustar a busca ou remover alguns filtros para ampliar os resultados.'
            }
            action={
              projects.length === 0 ? (
                <Button variant="accent" size="sm" onClick={openNew}>
                  <Plus size={14} />
                  Novo projeto
                </Button>
              ) : (
                <Button variant="soft" size="sm" onClick={clearFilters}>
                  Limpar filtros
                </Button>
              )
            }
          />
        </div>
      ) : view === 'cards' ? (
        renderCards()
      ) : (
        <>
          <div className="card hidden overflow-hidden lg:block">
            <table className="neo-table">
              <thead>
                <tr>
                  <th>Projeto</th>
                  <th>Status</th>
                  <th>Progresso</th>
                  <th>Prazo</th>
                  <th>Valor</th>
                  <th>Responsável</th>
                  <th className="w-[52px] text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((project) => {
                  const meta = PROJECT_STATUS_META[project.status]
                  const daysLeft = daysBetween(
                    startOfDay(new Date()),
                    startOfDay(new Date(project.dueDate)),
                  )
                  return (
                    <tr
                      key={project.id}
                      data-clickable="true"
                      onClick={() => setDrawerId(project.id)}
                    >
                      <td>
                        <div className="flex items-center gap-2.5">
                          <span
                            className="grid h-8 w-8 flex-none place-items-center rounded-[8px]"
                            style={{
                              color: TONE_STYLES[meta.tone].color,
                              backgroundColor: TONE_STYLES[meta.tone].bg,
                            }}
                          >
                            <FolderKanban size={14} />
                          </span>
                          <div className="min-w-0">
                            <p className="max-w-[210px] truncate text-[12px] font-semibold text-ink">
                              {project.name}
                            </p>
                            <p className="max-w-[210px] truncate text-[10px] text-muted">
                              {project.company}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Badge tone={meta.tone} dot>
                          {meta.label}
                        </Badge>
                      </td>
                      <td>
                        <div className="flex min-w-[130px] items-center gap-2">
                          <Progress value={project.progress} tone={meta.tone} height={5} />
                          <span className="w-8 flex-none text-right text-[10px] font-semibold tabular-nums text-muted">
                            {project.progress}%
                          </span>
                        </div>
                      </td>
                      <td>
                        <p className="text-[10.5px] text-ink">{formatShortDate(project.dueDate)}</p>
                        <p
                          className={cn(
                            'text-[9px]',
                            daysLeft < 0
                              ? 'text-[color:var(--danger-ink)]'
                              : daysLeft <= 7
                                ? 'text-[color:var(--warning-ink)]'
                                : 'text-faint',
                          )}
                        >
                          {daysLeft < 0 ? `${Math.abs(daysLeft)}d em atraso` : `${daysLeft}d`}
                        </p>
                      </td>
                      <td className="text-[11.5px] font-semibold tabular-nums">
                        {formatCurrency(project.value, true)}
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Avatar name={project.owner} size={22} />
                          <span className="max-w-[110px] truncate text-[10.5px] text-muted">
                            {project.owner}
                          </span>
                        </div>
                      </td>
                      <td onClick={(event) => event.stopPropagation()}>
                        <div className="flex justify-end">
                          <Dropdown
                            triggerLabel={`Ações de ${project.name}`}
                            triggerClassName="icon-btn icon-btn-sm icon-btn-ghost"
                            panelClassName="w-[168px]"
                            trigger={<Ellipsis size={15} />}
                          >
                            {(close) => (
                              <>
                                <DropdownItem
                                  icon={<Eye size={14} />}
                                  onClick={() => {
                                    close()
                                    setDrawerId(project.id)
                                  }}
                                >
                                  Ver detalhes
                                </DropdownItem>
                                <DropdownItem
                                  icon={<Pencil size={14} />}
                                  onClick={() => {
                                    close()
                                    openEdit(project)
                                  }}
                                >
                                  Editar projeto
                                </DropdownItem>
                                <DropdownItem
                                  icon={<Trash size={14} />}
                                  danger
                                  onClick={() => {
                                    close()
                                    setDeleteTarget(project)
                                  }}
                                >
                                  Excluir
                                </DropdownItem>
                              </>
                            )}
                          </Dropdown>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:hidden">{renderCards()}</div>
        </>
      )}

      <ProjectFormModal
        open={formOpen}
        project={formProject}
        onClose={() => {
          setFormOpen(false)
          setFormProject(null)
        }}
      />

      <ProjectDrawer
        project={drawerProject}
        open={Boolean(drawerProject)}
        onClose={() => setDrawerId(null)}
        onEdit={openEdit}
        onDelete={(project) => {
          setDrawerId(null)
          setDeleteTarget(project)
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir projeto"
        description={`Tem certeza que deseja excluir ${deleteTarget?.name ?? 'este projeto'}? Tarefas e histórico serão removidos permanentemente.`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteProject(deleteTarget.id)
          const paths = (deleteTarget.attachments ?? []).map((item) => item.path)
          if (paths.length > 0) {
            removeProjectFiles(paths).catch(() => undefined)
          }
          toast({
            title: 'Projeto excluído',
            description: `${deleteTarget.name} foi removido do portfólio.`,
            tone: 'success',
          })
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
