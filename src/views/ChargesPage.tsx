import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from '@/lib/next-router-compat'
import { motion } from 'framer-motion'
import {
  ArrowDownRight,
  ArrowUpRight,
  Barcode,
  BarChart3,
  CalendarDays,
  CircleCheck,
  CircleExclamationPoint,
  Copy,
  CreditCard,
  Download,
  Ellipsis,
  Eye,
  Landmark,
  Pencil,
  Plus,
  QrCode,
  ReceiptText,
  Search,
  Trash,
  Wallet,
} from 'lucide-react'
import type { Charge, ChargeStatus, PaymentMethod, Tone } from '../types'
import {
  CHARGE_STATUS_META,
  CHARGE_STATUS_OPTIONS,
  PAYMENT_METHOD_META,
  PAYMENT_METHOD_OPTIONS,
} from '../data/catalog'
import { useAppData } from '../contexts/AppDataContext'
import { useToast } from '../contexts/ToastContext'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Avatar } from '../components/ui/Avatar'
import { SearchField } from '../components/ui/SearchField'
import { Select } from '../components/ui/Field'
import { Dropdown, DropdownItem } from '../components/ui/Dropdown'
import { EmptyState } from '../components/ui/EmptyState'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Sparkline } from '../components/charts/Sparkline'
import { ChargeDrawer } from './charges/ChargeDrawer'
import { ChargeFormModal } from './charges/ChargeFormModal'
import { downloadCsv } from '../utils/csv'
import { formatCurrency, formatCurrencyShort, formatNumber } from '../utils/format'
import { daysBetween, formatShortDate, startOfDay, toDateInput } from '../utils/date'
import { cn } from '../utils/cn'

type SortMode = 'recentes' | 'vencimento' | 'valor'

const methodIcon: Record<PaymentMethod, typeof Copy> = {
  pix: QrCode,
  boleto: Barcode,
  cartao: CreditCard,
  transferencia: Landmark,
}

export function ChargesPage() {
  const { charges, markChargePaid, cancelCharge, deleteCharge } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'todos' | ChargeStatus>('todos')
  const [methodFilter, setMethodFilter] = useState<'todos' | PaymentMethod>('todos')
  const [sort, setSort] = useState<SortMode>('recentes')

  const [formOpen, setFormOpen] = useState(false)
  const [formCharge, setFormCharge] = useState<Charge | null>(null)
  const [drawerId, setDrawerId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Charge | null>(null)

  useEffect(() => {
    if (searchParams.get('novo') === '1') {
      setFormCharge(null)
      setFormOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('novo')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  useEffect(() => {
    const state = location.state as { chargeId?: string } | null
    if (state?.chargeId) {
      setDrawerId(state.chargeId)
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.state, location.pathname, navigate])

  const stats = useMemo(() => {
    const sum = (status: ChargeStatus) =>
      charges.filter((charge) => charge.status === status).reduce((total, charge) => total + charge.value, 0)
    const paidItems = charges.filter((charge) => charge.status === 'pago')
    const paid = sum('pago')
    const pending = sum('pendente')
    const overdue = sum('vencido')
    const ticket = paidItems.length > 0 ? paid / paidItems.length : 0
    return {
      paid,
      pending,
      overdue,
      ticket,
      paidCount: paidItems.length,
      pendingCount: charges.filter((charge) => charge.status === 'pendente').length,
      overdueCount: charges.filter((charge) => charge.status === 'vencido').length,
      canceledCount: charges.filter((charge) => charge.status === 'cancelado').length,
    }
  }, [charges])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    const items = charges.filter((charge) => {
      const matchesTerm =
        !term ||
        `${charge.client} ${charge.company} ${charge.description}`
          .toLowerCase()
          .includes(term)
      const matchesStatus = statusFilter === 'todos' || charge.status === statusFilter
      const matchesMethod = methodFilter === 'todos' || charge.method === methodFilter
      return matchesTerm && matchesStatus && matchesMethod
    })

    return [...items].sort((a, b) => {
      if (sort === 'valor') return b.value - a.value
      if (sort === 'vencimento')
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [charges, query, statusFilter, methodFilter, sort])

  const drawerCharge = charges.find((charge) => charge.id === drawerId) ?? null
  const filteredTotal = filtered.reduce((sum, charge) => sum + charge.value, 0)
  const hasFilters =
    query.trim().length > 0 || statusFilter !== 'todos' || methodFilter !== 'todos'

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('todos')
    setMethodFilter('todos')
  }

  const openNew = () => {
    setFormCharge(null)
    setFormOpen(true)
  }

  const openEdit = (charge: Charge) => {
    setDrawerId(null)
    setFormCharge(charge)
    setFormOpen(true)
  }

  const copyCode = async (charge: Charge) => {
    try {
      await navigator.clipboard.writeText(charge.code)
      toast({
        title: 'Código copiado',
        description: `${charge.client} · ${charge.description}`,
        tone: 'success',
      })
    } catch {
      toast({
        title: 'Não foi possível copiar',
        description: 'Abra os detalhes e copie o código manualmente.',
        tone: 'error',
      })
    }
  }

  const exportCsv = () => {
    if (filtered.length === 0) {
      toast({ title: 'Nada para exportar', description: 'Ajuste os filtros atuais.', tone: 'info' })
      return
    }
    downloadCsv(
      `kingleads-cobrancas-${toDateInput(new Date())}.csv`,
      filtered.map((charge) => ({
        Cliente: charge.client,
        Empresa: charge.company,
        Descrição: charge.description,
        Valor: charge.value.toFixed(2).replace('.', ','),
        Vencimento: formatShortDate(charge.dueDate),
        Status: CHARGE_STATUS_META[charge.status].label,
        Forma: PAYMENT_METHOD_META[charge.method].label,
        Emitida: formatShortDate(charge.createdAt),
        Pago: charge.paidAt ? formatShortDate(charge.paidAt) : '',
      })),
    )
    toast({
      title: 'Exportação concluída',
      description: `${filtered.length} cobranças exportadas em CSV.`,
      tone: 'success',
    })
  }

  const kpis: Array<{
    label: string
    value: string
    helper: string
    delta: number
    positive: boolean
    icon: typeof Wallet
    tone: Tone
    spark: number[]
    color: string
  }> = [
    {
      label: 'Recebido',
      value: formatCurrencyShort(stats.paid),
      helper: `${stats.paidCount} cobranças pagas`,
      delta: 12.8,
      positive: true,
      icon: CircleCheck,
      tone: 'success',
      spark: [24, 38, 32, 46, 42, 58, 54, 66],
      color: '#6dbf97',
    },
    {
      label: 'A receber',
      value: formatCurrencyShort(stats.pending),
      helper: `${stats.pendingCount} cobranças em aberto`,
      delta: 8.4,
      positive: true,
      icon: Wallet,
      tone: 'warning',
      spark: [52, 44, 48, 39, 44, 36, 40, 33],
      color: '#d9b26b',
    },
    {
      label: 'Em atraso',
      value: formatCurrencyShort(stats.overdue),
      helper: `${stats.overdueCount} cobranças vencidas`,
      delta: 4.1,
      positive: false,
      icon: CircleExclamationPoint,
      tone: 'danger',
      spark: [18, 22, 19, 26, 24, 31, 28, 34],
      color: '#dd8a8a',
    },
    {
      label: 'Ticket médio',
      value: formatCurrencyShort(stats.ticket),
      helper: 'por cobrança paga',
      delta: 3.6,
      positive: true,
      icon: BarChart3,
      tone: 'accent',
      spark: [30, 34, 31, 40, 37, 43, 41, 46],
      color: '#7898d4',
    },
  ]

  const renderActions = (charge: Charge, close: () => void) => (
    <>
      <DropdownItem
        icon={<Eye size={14} />}
        onClick={() => {
          close()
          setDrawerId(charge.id)
        }}
      >
        Ver detalhes
      </DropdownItem>
      <DropdownItem
        icon={<Pencil size={14} />}
        onClick={() => {
          close()
          openEdit(charge)
        }}
      >
        Editar cobrança
      </DropdownItem>
      <DropdownItem
        icon={<Copy size={14} />}
        onClick={() => {
          close()
          void copyCode(charge)
        }}
      >
        Copiar código
      </DropdownItem>
      {charge.status === 'pendente' || charge.status === 'vencido' ? (
        <DropdownItem
          icon={<CircleCheck size={14} />}
          onClick={() => {
            close()
            markChargePaid(charge.id)
            toast({
              title: 'Pagamento registrado',
              description: `${charge.client} · ${formatCurrency(charge.value)}`,
              tone: 'success',
            })
          }}
        >
          Marcar como pago
        </DropdownItem>
      ) : null}
      {charge.status === 'pendente' || charge.status === 'vencido' ? (
        <DropdownItem
          icon={<CircleExclamationPoint size={14} />}
          onClick={() => {
            close()
            cancelCharge(charge.id)
            toast({
              title: 'Cobrança cancelada',
              description: `${charge.client} · código invalidado.`,
              tone: 'info',
            })
          }}
        >
          Cancelar cobrança
        </DropdownItem>
      ) : null}
      <div className="my-1.5 h-px w-full bg-[color:var(--line)]" />
      <DropdownItem
        icon={<Trash size={14} />}
        danger
        onClick={() => {
          close()
          setDeleteTarget(charge)
        }}
      >
        Excluir
      </DropdownItem>
    </>
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cobrar Clientes"
        subtitle="Controle recebimentos, acompanhe vencimentos e gere cobranças em segundos."
        actions={
          <>
            <Button variant="ghost" onClick={exportCsv}>
              <Download size={15} />
              Exportar
            </Button>
            <Button variant="accent" onClick={openNew}>
              <Plus size={15} />
              Nova cobrança
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpis.map((item, index) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 9 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="card-flat overflow-hidden p-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <span
                className="grid h-9 w-9 flex-none place-items-center rounded-[9px]"
                style={{
                  color: `var(--${item.tone}-ink)`,
                  backgroundColor: `var(--${item.tone}-soft)`,
                }}
              >
                <item.icon size={16} />
              </span>
              <span
                className={cn(
                  'flex items-center gap-0.5 rounded-[6px] px-1.5 py-0.5 text-[9px] font-semibold',
                  item.positive
                    ? 'text-[color:var(--success-ink)]'
                    : 'text-[color:var(--danger-ink)]',
                )}
                style={{
                  backgroundColor: item.positive
                    ? 'var(--success-soft)'
                    : 'var(--danger-soft)',
                }}
              >
                {item.positive ? <ArrowUpRight size={9} /> : <ArrowDownRight size={9} />}
                {item.delta.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}%
              </span>
            </div>
            <div className="mt-2.5 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[19px] font-semibold leading-none tabular-nums tracking-[-0.035em] text-ink">
                  {item.value}
                </p>
                <p className="mt-1.5 text-[10px] font-medium text-muted">{item.label}</p>
                <p className="mt-0.5 hidden truncate text-[8.5px] text-faint sm:block">
                  {item.helper}
                </p>
              </div>
              <div className="w-[62px] flex-none opacity-80">
                <Sparkline values={item.spark} color={item.color} height={30} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="card p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Buscar cliente, empresa ou descrição…"
            className="lg:max-w-[330px]"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as 'todos' | ChargeStatus)}
              options={[{ value: 'todos', label: 'Todos os status' }, ...CHARGE_STATUS_OPTIONS]}
              containerClassName="w-[164px]"
              aria-label="Filtrar por status"
            />
            <Select
              value={methodFilter}
              onChange={(event) => setMethodFilter(event.target.value as 'todos' | PaymentMethod)}
              options={[{ value: 'todos', label: 'Todas as formas' }, ...PAYMENT_METHOD_OPTIONS]}
              containerClassName="w-[170px]"
              aria-label="Filtrar por forma de pagamento"
            />
            <Select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortMode)}
              options={[
                { value: 'recentes', label: 'Mais recentes' },
                { value: 'vencimento', label: 'Vencimento' },
                { value: 'valor', label: 'Maior valor' },
              ]}
              containerClassName="w-[150px]"
              aria-label="Ordenar cobranças"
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
              <span className="font-semibold text-ink">{filtered.length}</span> de {charges.length}
            </span>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Search size={22} />}
            title={charges.length === 0 ? 'Nenhuma cobrança cadastrada' : 'Nenhuma cobrança encontrada'}
            description={
              charges.length === 0
                ? 'Gere sua primeira cobrança para acompanhar recebimentos e vencimentos.'
                : 'Tente ajustar a busca ou remover alguns filtros.'
            }
            action={
              charges.length === 0 ? (
                <Button variant="accent" size="sm" onClick={openNew}>
                  <Plus size={14} />
                  Nova cobrança
                </Button>
              ) : (
                <Button variant="soft" size="sm" onClick={clearFilters}>
                  Limpar filtros
                </Button>
              )
            }
          />
        </div>
      ) : (
        <>
          <div className="card hidden overflow-hidden lg:block">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--line)] px-4 py-3">
              <div className="flex items-center gap-2">
                <ReceiptText size={14} className="text-[color:var(--accent-ink)]" />
                <p className="text-[12px] font-semibold text-ink">Todas as cobranças</p>
                <Badge tone="neutral">{charges.length}</Badge>
              </div>
              <div className="flex items-center gap-3 text-[9.5px] text-muted">
                <span>
                  Total filtrado:{' '}
                  <span className="font-semibold tabular-nums text-ink">
                    {formatCurrency(filteredTotal)}
                  </span>
                </span>
                <span className="hidden h-3 w-px bg-[color:var(--line)] sm:block" />
                <span className="hidden sm:block">
                  {formatNumber(stats.overdueCount)} em atraso
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="neo-table">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Descrição</th>
                    <th>Vencimento</th>
                    <th>Forma</th>
                    <th>Valor</th>
                    <th>Status</th>
                    <th className="w-[52px] text-right">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((charge) => {
                    const meta = CHARGE_STATUS_META[charge.status]
                    const MethodIcon = methodIcon[charge.method]
                    const daysLeft = daysBetween(
                      startOfDay(new Date()),
                      startOfDay(new Date(charge.dueDate)),
                    )
                    return (
                      <tr
                        key={charge.id}
                        data-clickable="true"
                        onClick={() => setDrawerId(charge.id)}
                      >
                        <td>
                          <div className="flex items-center gap-2.5">
                            <Avatar name={charge.client} size={30} />
                            <div className="min-w-0">
                              <p className="max-w-[150px] truncate text-[11.5px] font-semibold text-ink">
                                {charge.client}
                              </p>
                              <p className="max-w-[150px] truncate text-[9.5px] text-muted">
                                {charge.company}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td>
                          <p className="max-w-[220px] truncate text-[10.5px] text-muted">
                            {charge.description}
                          </p>
                        </td>
                        <td>
                          <p className="text-[10.5px] font-medium text-ink">
                            {formatShortDate(charge.dueDate)}
                          </p>
                          <p
                            className={cn(
                              'text-[8.5px]',
                              charge.status === 'vencido'
                                ? 'text-[color:var(--danger-ink)]'
                                : charge.status === 'pendente' && daysLeft <= 3
                                  ? 'text-[color:var(--warning-ink)]'
                                  : 'text-faint',
                            )}
                          >
                            {charge.status === 'vencido'
                              ? `${Math.abs(daysLeft)}d em atraso`
                              : charge.status === 'pago'
                                ? 'Recebida'
                                : charge.status === 'cancelado'
                                  ? 'Cancelada'
                                  : daysLeft === 0
                                    ? 'Vence hoje'
                                    : `em ${daysLeft}d`}
                          </p>
                        </td>
                        <td>
                          <span className="flex items-center gap-1.5 text-[10px] text-muted">
                            <MethodIcon size={12} className="text-faint" />
                            {PAYMENT_METHOD_META[charge.method].label}
                          </span>
                        </td>
                        <td className="text-[11.5px] font-semibold tabular-nums">
                          {formatCurrency(charge.value)}
                        </td>
                        <td>
                          <Badge tone={meta.tone} dot>
                            {meta.label}
                          </Badge>
                        </td>
                        <td onClick={(event) => event.stopPropagation()}>
                          <div className="flex justify-end">
                            <Dropdown
                              triggerLabel={`Ações de ${charge.client}`}
                              triggerClassName="icon-btn icon-btn-sm icon-btn-ghost"
                              panelClassName="w-[188px]"
                              trigger={<Ellipsis size={15} />}
                            >
                              {(close) => renderActions(charge, close)}
                            </Dropdown>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[color:var(--line)] px-4 py-2.5 text-[9.5px] text-muted">
              <span className="flex items-center gap-1.5">
                <CircleCheck size={11} className="text-[color:var(--success-ink)]" />
                {stats.paidCount} recebidas · {stats.pendingCount} em aberto ·{' '}
                {stats.canceledCount} canceladas
              </span>
              <span>
                Total geral:{' '}
                <span className="font-semibold tabular-nums text-ink">
                  {formatCurrency(charges.reduce((sum, charge) => sum + charge.value, 0))}
                </span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:hidden">
            {filtered.map((charge) => {
              const meta = CHARGE_STATUS_META[charge.status]
              const MethodIcon = methodIcon[charge.method]
              const daysLeft = daysBetween(
                startOfDay(new Date()),
                startOfDay(new Date(charge.dueDate)),
              )
              return (
                <article
                  key={charge.id}
                  onClick={() => setDrawerId(charge.id)}
                  className="card-flat relative cursor-pointer overflow-hidden p-3.5 transition-shadow hover:shadow-[var(--shadow-md)]"
                >
                  <span
                    className="absolute inset-y-3 left-0 w-[3px] rounded-r-full"
                    style={{ background: `var(--${meta.tone})` }}
                  />
                  <div className="flex items-start gap-2.5">
                    <Avatar name={charge.client} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-semibold text-ink">
                        {charge.client}
                      </p>
                      <p className="truncate text-[9.5px] text-muted">{charge.company}</p>
                    </div>
                    <Badge tone={meta.tone} dot>
                      {meta.label}
                    </Badge>
                  </div>
                  <p className="mt-2.5 line-clamp-1 text-[10px] text-muted">
                    {charge.description}
                  </p>
                  <div className="mt-2.5 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[16px] font-semibold tabular-nums tracking-[-0.02em] text-ink">
                        {formatCurrency(charge.value)}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-[9px] text-faint">
                        <CalendarDays size={10} />
                        {formatShortDate(charge.dueDate)}
                        {charge.status === 'vencido'
                          ? ` · ${Math.abs(daysLeft)}d em atraso`
                          : charge.status === 'pendente'
                            ? ` · em ${daysLeft}d`
                            : ''}
                      </p>
                    </div>
                    <span className="flex items-center gap-1.5 text-[9.5px] text-muted">
                      <MethodIcon size={12} />
                      {PAYMENT_METHOD_META[charge.method].label}
                    </span>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}

      <ChargeFormModal
        open={formOpen}
        charge={formCharge}
        onClose={() => {
          setFormOpen(false)
          setFormCharge(null)
        }}
      />

      <ChargeDrawer
        charge={drawerCharge}
        open={Boolean(drawerCharge)}
        onClose={() => setDrawerId(null)}
        onEdit={openEdit}
        onDelete={(charge) => {
          setDrawerId(null)
          setDeleteTarget(charge)
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir cobrança"
        description={`Tem certeza que deseja excluir a cobrança de ${deleteTarget?.client ?? 'este cliente'}? O histórico financeiro será removido permanentemente.`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteCharge(deleteTarget.id)
          toast({
            title: 'Cobrança excluída',
            description: `${deleteTarget.client} · ${deleteTarget.description}`,
            tone: 'success',
          })
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
