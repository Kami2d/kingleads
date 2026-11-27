import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from '@/lib/next-router-compat'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Ellipsis,
  Eye,
  LayoutGrid,
  Pencil,
  Plus,
  Table2,
  Trash,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react'
import type { Lead, LeadOrigin, LeadStatus, Tone } from '../types'
import {
  LEAD_ORIGIN_META,
  LEAD_ORIGIN_OPTIONS,
  LEAD_STATUS_META,
  LEAD_STATUS_OPTIONS,
} from '../data/catalog'
import { owners } from '../data/referenceData'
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
import { Checkbox } from '../components/ui/Checkbox'
import { EmptyState } from '../components/ui/EmptyState'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { LeadFormModal } from './leads/LeadFormModal'
import { LeadDrawer } from './leads/LeadDrawer'
import { ImportLeadsModal } from './leads/ImportLeadsModal'
import { BrandIcon } from '../components/ui/BrandIcon'
import { downloadCsv } from '../utils/csv'
import { formatCurrency } from '../utils/format'
import { formatShortDate, relativeTime } from '../utils/date'
import { cn } from '../utils/cn'

type ViewMode = 'table' | 'cards'
type SortMode = 'recentes' | 'valor' | 'nome'

const ORIGIN_TONE: Record<LeadOrigin, Tone> = {
  instagram: 'violet',
  whatsapp: 'success',
  site: 'warning',
  indicacao: 'accent',
  outros: 'neutral',
}

export function LeadsPage() {
  const { leads, deleteLead, deleteLeads } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'todos' | LeadStatus>('todos')
  const [originFilter, setOriginFilter] = useState<'todos' | LeadOrigin>('todos')
  const [ownerFilter, setOwnerFilter] = useState('todos')
  const [sort, setSort] = useState<SortMode>('recentes')
  const [view, setView] = useState<ViewMode>('table')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<string[]>([])

  const [formOpen, setFormOpen] = useState(false)
  const [formLead, setFormLead] = useState<Lead | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [drawerId, setDrawerId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)

  useEffect(() => {
    if (searchParams.get('novo') === '1') {
      setFormLead(null)
      setFormOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('novo')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  useEffect(() => {
    const state = location.state as { leadId?: string } | null
    if (state?.leadId) {
      setDrawerId(state.leadId)
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.state, location.pathname, navigate])

  useEffect(() => {
    setPage(1)
  }, [query, statusFilter, originFilter, ownerFilter, sort, view])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    const items = leads.filter((lead) => {
      const matchesTerm =
        !term ||
        `${lead.name} ${lead.company} ${lead.email} ${lead.phone}`.toLowerCase().includes(term)
      const matchesStatus = statusFilter === 'todos' || lead.status === statusFilter
      const matchesOrigin = originFilter === 'todos' || lead.origin === originFilter
      const matchesOwner = ownerFilter === 'todos' || lead.owner === ownerFilter
      return matchesTerm && matchesStatus && matchesOrigin && matchesOwner
    })

    return [...items].sort((a, b) => {
      if (sort === 'valor') return b.value - a.value
      if (sort === 'nome') return a.name.localeCompare(b.name, 'pt-BR')
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [leads, query, statusFilter, originFilter, ownerFilter, sort])

  const pageSize = view === 'table' ? 8 : 9
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const pageIds = pageItems.map((lead) => lead.id)
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id))
  const drawerLead = leads.find((lead) => lead.id === drawerId) ?? null

  const counts = useMemo(
    () => ({
      total: leads.length,
      novos: leads.filter((lead) => lead.status === 'novo' || lead.status === 'nao_contatado')
        .length,
      qualificados: leads.filter(
        (lead) => lead.status === 'qualificado' || lead.status === 'em_negociacao',
      ).length,
      convertidos: leads.filter((lead) => lead.status === 'convertido').length,
    }),
    [leads],
  )

  const hasFilters =
    query.trim().length > 0 ||
    statusFilter !== 'todos' ||
    originFilter !== 'todos' ||
    ownerFilter !== 'todos'

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('todos')
    setOriginFilter('todos')
    setOwnerFilter('todos')
  }

  const toggleSelected = (id: string) => {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  const togglePage = () => {
    if (allPageSelected) {
      setSelected((current) => current.filter((id) => !pageIds.includes(id)))
    } else {
      setSelected((current) => Array.from(new Set([...current, ...pageIds])))
    }
  }

  const openNew = () => {
    setFormLead(null)
    setFormOpen(true)
  }

  const openEdit = (lead: Lead) => {
    setFormLead(lead)
    setFormOpen(true)
  }

  const exportLeads = (rows = filtered) => {
    if (rows.length === 0) {
      toast({
        title: 'Nada para exportar',
        description: 'Ajuste os filtros para encontrar leads antes de exportar.',
        tone: 'error',
      })
      return
    }
    downloadCsv(
      `leads-kingleads-${new Date().toISOString().slice(0, 10)}.csv`,
      rows.map((lead) => ({
        Nome: lead.name,
        Empresa: lead.company,
        Email: lead.email,
        Telefone: lead.phone,
        Origem: LEAD_ORIGIN_META[lead.origin].label,
        Status: LEAD_STATUS_META[lead.status].label,
        'Valor (R$)': lead.value.toFixed(2).replace('.', ','),
        Responsavel: lead.owner,
        'Criado em': formatShortDate(lead.createdAt),
      })),
    )
    toast({
      title: 'Exportação concluída',
      description: `${rows.length} leads foram exportados em CSV.`,
      tone: 'success',
    })
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    deleteLead(deleteTarget.id)
    setSelected((current) => current.filter((id) => id !== deleteTarget.id))
    if (drawerId === deleteTarget.id) setDrawerId(null)
    toast({
      title: 'Lead excluído',
      description: `${deleteTarget.name} foi removido da base.`,
      tone: 'success',
    })
    setDeleteTarget(null)
  }

  const confirmBulkDelete = () => {
    deleteLeads(selected)
    toast({
      title: 'Leads excluídos',
      description: `${selected.length} leads foram removidos da base.`,
      tone: 'success',
    })
    setSelected([])
    setBulkDeleteOpen(false)
  }

  const renderLeadCard = (lead: Lead) => {
    const statusMeta = LEAD_STATUS_META[lead.status]
    return (
      <article
        key={lead.id}
        onClick={() => setDrawerId(lead.id)}
        className="card card-hover group cursor-pointer p-4"
      >
        <div className="flex items-start gap-2.5">
          <Checkbox
            checked={selected.includes(lead.id)}
            onChange={() => toggleSelected(lead.id)}
            className="mt-1"
            label={`Selecionar ${lead.name}`}
          />
          <Avatar name={lead.name} size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold text-ink">{lead.name}</p>
            <p className="truncate text-[10.5px] text-muted">{lead.company}</p>
          </div>
          <Badge tone={statusMeta.tone} dot>
            {statusMeta.label}
          </Badge>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 rounded-[9px] bg-[color:var(--surface-soft)] px-3 py-2">
          <div>
            <p className="text-[8.5px] font-medium uppercase tracking-[0.08em] text-faint">
              Valor potencial
            </p>
            <p className="mt-0.5 text-[12.5px] font-semibold tabular-nums text-ink">
              {formatCurrency(lead.value, true)}
            </p>
          </div>
          <OriginTag origin={lead.origin} />
        </div>

        <div className="mt-3 flex items-center gap-2">
          <Avatar name={lead.owner} size={20} />
          <span className="min-w-0 flex-1 truncate text-[9.5px] text-muted">{lead.owner}</span>
          <span className="flex-none text-[9px] text-faint">{relativeTime(lead.createdAt)}</span>
          <div onClick={(event) => event.stopPropagation()}>
            <Dropdown
              triggerLabel="Ações do lead"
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
                      setDrawerId(lead.id)
                    }}
                  >
                    Ver detalhes
                  </DropdownItem>
                  <DropdownItem
                    icon={<Pencil size={14} />}
                    onClick={() => {
                      close()
                      openEdit(lead)
                    }}
                  >
                    Editar lead
                  </DropdownItem>
                  <DropdownItem
                    icon={<Trash size={14} />}
                    danger
                    onClick={() => {
                      close()
                      setDeleteTarget(lead)
                    }}
                  >
                    Excluir
                  </DropdownItem>
                </>
              )}
            </Dropdown>
          </div>
        </div>
      </article>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leads"
        subtitle="Gerencie oportunidades, acompanhe a qualificação e mantenha o time comercial em ritmo."
        actions={
          <>
            <Button variant="ghost" onClick={() => setImportOpen(true)}>
              <Upload size={15} />
              <span className="hidden sm:inline">Importar</span>
            </Button>
            <Button variant="soft" onClick={() => exportLeads()}>
              <Download size={15} />
              <span className="hidden sm:inline">Exportar</span>
            </Button>
            <Button variant="accent" onClick={openNew}>
              <Plus size={15} />
              Novo lead
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: 'Base total', value: counts.total, icon: Users, tone: 'accent' as Tone },
          { label: 'Aguardando contato', value: counts.novos, icon: UserPlus, tone: 'neutral' as Tone },
          { label: 'Qualificados', value: counts.qualificados, icon: Eye, tone: 'warning' as Tone },
          { label: 'Convertidos', value: counts.convertidos, icon: Users, tone: 'success' as Tone },
        ].map((item) => (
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
            </div>
          </div>
        ))}
      </div>

      <div className="card p-3.5 sm:p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Buscar por nome, empresa, e-mail ou telefone…"
              className="lg:max-w-[340px]"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as 'todos' | LeadStatus)}
                options={[{ value: 'todos', label: 'Todos os status' }, ...LEAD_STATUS_OPTIONS]}
                containerClassName="w-[142px]"
                aria-label="Filtrar por status"
              />
              <Select
                value={originFilter}
                onChange={(event) => setOriginFilter(event.target.value as 'todos' | LeadOrigin)}
                options={[{ value: 'todos', label: 'Todas as origens' }, ...LEAD_ORIGIN_OPTIONS]}
                containerClassName="w-[146px]"
                aria-label="Filtrar por origem"
              />
              <Select
                value={ownerFilter}
                onChange={(event) => setOwnerFilter(event.target.value)}
                options={[
                  { value: 'todos', label: 'Todos os responsáveis' },
                  ...owners.map((owner) => ({ value: owner, label: owner })),
                ]}
                containerClassName="w-[170px]"
                aria-label="Filtrar por responsável"
              />
              <Select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortMode)}
                options={[
                  { value: 'recentes', label: 'Mais recentes' },
                  { value: 'valor', label: 'Maior valor' },
                  { value: 'nome', label: 'Nome A–Z' },
                ]}
                containerClassName="w-[142px]"
                aria-label="Ordenar leads"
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
              <SegmentedControl
                options={[
                  { value: 'table', label: 'Tabela', icon: <Table2 size={13} /> },
                  { value: 'cards', label: 'Cards', icon: <LayoutGrid size={13} /> },
                ]}
                value={view}
                onChange={setView}
                ariaLabel="Modo de visualização"
              />
            </div>
          </div>

          {selected.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2.5 rounded-[9px] border border-[color:var(--accent-border)] bg-[color:var(--accent-soft)] px-3 py-2">
              <span className="text-[10.5px] font-semibold text-[color:var(--accent-ink)]">
                {selected.length} {selected.length === 1 ? 'lead selecionado' : 'leads selecionados'}
              </span>
              <div className="ml-auto flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => exportLeads(leads.filter((lead) => selected.includes(lead.id)))}
                >
                  <Download size={12} />
                  Exportar
                </Button>
                <Button variant="danger" size="sm" onClick={() => setBulkDeleteOpen(true)}>
                  <Trash size={12} />
                  Excluir
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Users size={22} />}
            title={leads.length === 0 ? 'Nenhum lead cadastrado' : 'Nenhum lead encontrado'}
            description={
              leads.length === 0
                ? 'Cadastre seu primeiro lead ou importe uma lista para começar.'
                : 'Tente ajustar a busca ou remover alguns filtros para ampliar os resultados.'
            }
            action={
              leads.length === 0 ? (
                <Button variant="accent" size="sm" onClick={openNew}>
                  <Plus size={14} />
                  Novo lead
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {pageItems.map(renderLeadCard)}
        </div>
      ) : (
        <>
          <div className="card hidden overflow-hidden lg:block">
            <table className="neo-table">
              <thead>
                <tr>
                  <th className="w-[44px]">
                    <Checkbox
                      checked={allPageSelected}
                      onChange={togglePage}
                      label="Selecionar todos os leads da página"
                    />
                  </th>
                  <th>Lead</th>
                  <th>Status</th>
                  <th>Origem</th>
                  <th>Valor</th>
                  <th>Responsável</th>
                  <th>Criado</th>
                  <th className="w-[52px] text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((lead) => {
                  const statusMeta = LEAD_STATUS_META[lead.status]
                  return (
                    <tr
                      key={lead.id}
                      data-clickable="true"
                      onClick={() => setDrawerId(lead.id)}
                    >
                      <td onClick={(event) => event.stopPropagation()}>
                        <Checkbox
                          checked={selected.includes(lead.id)}
                          onChange={() => toggleSelected(lead.id)}
                          label={`Selecionar ${lead.name}`}
                        />
                      </td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={lead.name} size={31} />
                          <div className="min-w-0">
                            <p className="max-w-[190px] truncate text-[12px] font-semibold text-ink">
                              {lead.name}
                            </p>
                            <p className="max-w-[190px] truncate text-[10px] text-muted">
                              {lead.company}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Badge tone={statusMeta.tone} dot>
                          {statusMeta.label}
                        </Badge>
                      </td>
                      <td>
                        <OriginTag origin={lead.origin} />
                      </td>
                      <td className="text-[12px] font-semibold tabular-nums">
                        {formatCurrency(lead.value, true)}
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Avatar name={lead.owner} size={22} />
                          <span className="max-w-[110px] truncate text-[10.5px] text-muted">
                            {lead.owner}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="text-[10.5px] text-muted">
                          {formatShortDate(lead.createdAt)}
                        </span>
                      </td>
                      <td onClick={(event) => event.stopPropagation()}>
                        <div className="flex justify-end">
                          <Dropdown
                            triggerLabel="Ações do lead"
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
                                    setDrawerId(lead.id)
                                  }}
                                >
                                  Ver detalhes
                                </DropdownItem>
                                <DropdownItem
                                  icon={<Pencil size={14} />}
                                  onClick={() => {
                                    close()
                                    openEdit(lead)
                                  }}
                                >
                                  Editar lead
                                </DropdownItem>
                                <DropdownItem
                                  icon={<Trash size={14} />}
                                  danger
                                  onClick={() => {
                                    close()
                                    setDeleteTarget(lead)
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {pageItems.map(renderLeadCard)}
          </div>
        </>
      )}

      {filtered.length > 0 ? (
        <div className="flex flex-col items-center justify-between gap-3 rounded-[12px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] px-4 py-2.5 sm:flex-row">
          <p className="text-[10.5px] text-muted">
            Exibindo{' '}
            <span className="font-semibold text-ink">
              {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, filtered.length)}
            </span>{' '}
            de <span className="font-semibold text-ink">{filtered.length}</span> leads
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={currentPage === 1}
              aria-label="Página anterior"
              className="icon-btn icon-btn-sm disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
              <button
                key={number}
                type="button"
                onClick={() => setPage(number)}
                className={cn(
                  'grid h-7 w-7 place-items-center rounded-[7px] text-[10.5px] font-semibold transition-all',
                  number === currentPage
                    ? 'bg-[color:var(--bg)] text-ink shadow-[var(--shadow-in-sm)]'
                    : 'text-muted hover:bg-[color:var(--hover)] hover:text-ink',
                )}
              >
                {number}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
              disabled={currentPage === pageCount}
              aria-label="Próxima página"
              className="icon-btn icon-btn-sm disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      ) : null}

      <LeadFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setFormLead(null)
        }}
        lead={formLead}
      />

      <ImportLeadsModal open={importOpen} onClose={() => setImportOpen(false)} />

      <LeadDrawer
        lead={drawerLead}
        open={Boolean(drawerLead)}
        onClose={() => setDrawerId(null)}
        onEdit={openEdit}
        onDelete={(lead) => {
          setDrawerId(null)
          setDeleteTarget(lead)
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir lead"
        description={`Tem certeza que deseja excluir ${deleteTarget?.name ?? 'este lead'}? Essa ação não pode ser desfeita.`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        title="Excluir leads selecionados"
        description={`Você está prestes a excluir ${selected.length} leads. Essa ação não pode ser desfeita.`}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={confirmBulkDelete}
      />
    </div>
  )
}

function OriginTag({ origin }: { origin: LeadOrigin }) {
  return (
    <Badge tone={ORIGIN_TONE[origin]} className="gap-1.5">
      {origin === 'instagram' ? <BrandIcon name="instagram" size={10} /> : null}
      {origin === 'whatsapp' ? <BrandIcon name="whatsapp" size={10} /> : null}
      {LEAD_ORIGIN_META[origin].label}
    </Badge>
  )
}
