import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { useSearchParams } from '@/lib/next-router-compat'
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Download,
  GripVertical,
  MessageSquare,
  Plus,
  SquareKanban,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import type { Deal, DealStage, Priority, Tone } from '../types'
import {
  DEAL_STAGES,
  DEAL_STAGE_META,
  PRIORITY_META,
  PRIORITY_OPTIONS,
  TONE_STYLES,
} from '../data/catalog'
import { owners } from '../data/referenceData'
import { useAppData } from '../contexts/AppDataContext'
import { useToast } from '../contexts/ToastContext'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Avatar } from '../components/ui/Avatar'
import { SearchField } from '../components/ui/SearchField'
import { Select } from '../components/ui/Field'
import { EmptyState } from '../components/ui/EmptyState'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { DealDrawer } from './crm/DealDrawer'
import { DealFormModal } from './crm/DealFormModal'
import { formatCurrencyShort } from '../utils/format'
import { relativeTime } from '../utils/date'
import { downloadCsv } from '../utils/csv'
import { cn } from '../utils/cn'

const STAGE_PROBABILITY: Record<DealStage, number> = {
  novo_contato: 10,
  primeiro_contato: 20,
  qualificacao: 40,
  negociacao: 60,
  proposta: 75,
  fechado: 100,
  perdido: 0,
}

export function CrmPage() {
  const { deals, moveDeal, deleteDeal } = useAppData()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [query, setQuery] = useState('')
  const [ownerFilter, setOwnerFilter] = useState('todos')
  const [priorityFilter, setPriorityFilter] = useState<'todas' | Priority>('todas')
  const [dragOverStage, setDragOverStage] = useState<DealStage | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)

  const boardRef = useRef<HTMLDivElement>(null)
  const stageClickLockRef = useRef(false)
  const unlockTimerRef = useRef<number | null>(null)
  const [boardScroll, setBoardScroll] = useState<{
    left: boolean
    right: boolean
    active: DealStage
  }>({ left: false, right: true, active: DEAL_STAGES[0] })

  const [formOpen, setFormOpen] = useState(false)
  const [formDeal, setFormDeal] = useState<Deal | null>(null)
  const [formStage, setFormStage] = useState<DealStage>('novo_contato')
  const [drawerId, setDrawerId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Deal | null>(null)

  const hasFilters = query.trim().length > 0 || ownerFilter !== 'todos' || priorityFilter !== 'todas'

  useEffect(() => {
    if (searchParams.get('novo') === '1') {
      setFormDeal(null)
      setFormStage('novo_contato')
      setFormOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('novo')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return deals.filter((deal) => {
      const matchesTerm =
        !term || `${deal.title} ${deal.company} ${deal.contactName}`.toLowerCase().includes(term)
      const matchesOwner = ownerFilter === 'todos' || deal.owner === ownerFilter
      const matchesPriority = priorityFilter === 'todas' || deal.priority === priorityFilter
      return matchesTerm && matchesOwner && matchesPriority
    })
  }, [deals, query, ownerFilter, priorityFilter])

  const grouped = useMemo(() => {
    const map = {} as Record<DealStage, Deal[]>
    DEAL_STAGES.forEach((stage) => {
      map[stage] = filtered.filter((deal) => deal.stage === stage)
    })
    return map
  }, [filtered])

  const summary = useMemo(() => {
    const open = deals.filter((deal) => deal.stage !== 'fechado' && deal.stage !== 'perdido')
    const openValue = open.reduce((sum, deal) => sum + deal.value, 0)
    const weighted = open.reduce(
      (sum, deal) => sum + (deal.value * STAGE_PROBABILITY[deal.stage]) / 100,
      0,
    )
    const won = deals.filter((deal) => deal.stage === 'fechado')
    return {
      openValue,
      weighted,
      wonValue: won.reduce((sum, deal) => sum + deal.value, 0),
      wonCount: won.length,
      openCount: open.length,
      averageTicket: openValue / Math.max(1, open.length),
    }
  }, [deals])

  const drawerDeal = deals.find((deal) => deal.id === drawerId) ?? null
  const boardTotal = filtered.reduce((sum, deal) => sum + deal.value, 0)

  const clearFilters = () => {
    setQuery('')
    setOwnerFilter('todos')
    setPriorityFilter('todas')
  }

  const getStageColumns = useCallback(() => {
    return Array.from(boardRef.current?.querySelectorAll<HTMLElement>('[data-stage-column]') ?? [])
  }, [])

  const syncBoardScroll = useCallback(() => {
    const board = boardRef.current
    if (!board) return

    const maxScroll = board.scrollWidth - board.clientWidth
    let active = DEAL_STAGES[0]
    getStageColumns().forEach((column) => {
      if (column.offsetLeft - board.scrollLeft <= 48) {
        active = column.dataset.stageColumn as DealStage
      }
    })

    setBoardScroll((current) => {
      const next = {
        left: board.scrollLeft > 4,
        right: board.scrollLeft < maxScroll - 4,
        active: stageClickLockRef.current ? current.active : active,
      }
      return current.left === next.left && current.right === next.right && current.active === next.active
        ? current
        : next
    })
  }, [getStageColumns])

  const scrollBoard = (direction: -1 | 1) => {
    const board = boardRef.current
    const column = getStageColumns()[0]
    if (!board || !column) return
    board.scrollBy({ left: direction * (column.offsetWidth + 12), behavior: 'smooth' })
  }

  const scrollToStage = (stage: DealStage) => {
    const board = boardRef.current
    const column = getStageColumns().find((item) => item.dataset.stageColumn === stage)
    if (!board || !column) return
    board.scrollTo({ left: Math.max(0, column.offsetLeft - 4), behavior: 'smooth' })
  }

  const jumpToStage = (stage: DealStage) => {
    stageClickLockRef.current = true
    setBoardScroll((current) => ({ ...current, active: stage }))
    scrollToStage(stage)
    if (unlockTimerRef.current !== null) window.clearTimeout(unlockTimerRef.current)
    unlockTimerRef.current = window.setTimeout(() => {
      stageClickLockRef.current = false
      unlockTimerRef.current = null
    }, 600)
  }

  const autoScrollWhileDragging = (event: DragEvent<HTMLDivElement>) => {
    const board = boardRef.current
    if (!board || draggingId === null) return
    const rect = board.getBoundingClientRect()
    const edge = 88
    if (event.clientX < rect.left + edge) board.scrollLeft -= 20
    else if (event.clientX > rect.right - edge) board.scrollLeft += 20
  }

  useEffect(() => {
    syncBoardScroll()
  }, [filtered, syncBoardScroll])

  useEffect(() => {
    const board = boardRef.current
    if (!board || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(syncBoardScroll)
    observer.observe(board)
    return () => observer.disconnect()
  }, [syncBoardScroll])

  useEffect(
    () => () => {
      if (unlockTimerRef.current !== null) window.clearTimeout(unlockTimerRef.current)
    },
    [],
  )

  const openNew = (stage: DealStage = 'novo_contato') => {
    setFormDeal(null)
    setFormStage(stage)
    setFormOpen(true)
  }

  const openEdit = (deal: Deal) => {
    setFormDeal(deal)
    setFormOpen(true)
  }

  const onDragStart = (event: DragEvent<HTMLElement>, deal: Deal) => {
    setDraggingId(deal.id)
    event.dataTransfer.setData('text/plain', deal.id)
    event.dataTransfer.effectAllowed = 'move'
  }

  const onDrop = (event: DragEvent<HTMLDivElement>, stage: DealStage) => {
    event.preventDefault()
    const id = event.dataTransfer.getData('text/plain') || draggingId
    setDragOverStage(null)
    setDraggingId(null)
    if (!id) return
    const deal = deals.find((item) => item.id === id)
    if (!deal || deal.stage === stage) return
    moveDeal(id, stage)
    toast({
      title: 'Negócio movimentado',
      description: `${deal.company} agora está em ${DEAL_STAGE_META[stage].label.toLowerCase()}.`,
      tone: 'success',
    })
  }

  const exportDeals = () => {
    if (filtered.length === 0) {
      toast({
        title: 'Nada para exportar',
        description: 'Ajuste os filtros para encontrar negócios antes de exportar.',
        tone: 'error',
      })
      return
    }
    downloadCsv(
      `pipeline-kingleads-${new Date().toISOString().slice(0, 10)}.csv`,
      filtered.map((deal) => ({
        Negocio: deal.title,
        Empresa: deal.company,
        Contato: deal.contactName,
        Etapa: DEAL_STAGE_META[deal.stage].label,
        Prioridade: PRIORITY_META[deal.priority].label,
        'Valor (R$)': deal.value.toFixed(2).replace('.', ','),
        Responsavel: deal.owner,
      })),
    )
    toast({
      title: 'Pipeline exportado',
      description: `${filtered.length} negócios foram exportados em CSV.`,
      tone: 'success',
    })
  }

  const summaryCards: Array<{
    label: string
    value: string
    helper: string
    icon: typeof Wallet
    tone: Tone
  }> = [
    {
      label: 'Pipeline aberto',
      value: formatCurrencyShort(summary.openValue),
      helper: `${summary.openCount} negócios em andamento`,
      icon: SquareKanban,
      tone: 'accent',
    },
    {
      label: 'Previsão ponderada',
      value: formatCurrencyShort(summary.weighted),
      helper: 'Ponderada por etapa do funil',
      icon: TrendingUp,
      tone: 'violet',
    },
    {
      label: 'Ganhos fechados',
      value: formatCurrencyShort(summary.wonValue),
      helper: `${summary.wonCount} negócios convertidos`,
      icon: BadgeCheck,
      tone: 'success',
    },
    {
      label: 'Ticket médio',
      value: formatCurrencyShort(summary.averageTicket),
      helper: 'Média dos negócios abertos',
      icon: Wallet,
      tone: 'warning',
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="CRM"
        subtitle="Visualize o pipeline completo, mova negócios entre etapas e mantenha o time alinhado."
        actions={
          <>
            <Button variant="ghost" onClick={exportDeals}>
              <Download size={15} />
              <span className="hidden sm:inline">Exportar</span>
            </Button>
            <Button variant="accent" onClick={() => openNew()}>
              <Plus size={15} />
              Novo negócio
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {summaryCards.map((item) => (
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
              <p className="mt-0.5 hidden truncate text-[9px] text-faint sm:block">{item.helper}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Buscar por negócio, empresa ou contato…"
            className="lg:max-w-[340px]"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={ownerFilter}
              onChange={(event) => setOwnerFilter(event.target.value)}
              options={[
                { value: 'todos', label: 'Todos os responsáveis' },
                ...owners.map((owner) => ({ value: owner, label: owner })),
              ]}
              containerClassName="w-[174px]"
              aria-label="Filtrar por responsável"
            />
            <Select
              value={priorityFilter}
              onChange={(event) =>
                setPriorityFilter(event.target.value as 'todas' | Priority)
              }
              options={[{ value: 'todas', label: 'Todas as prioridades' }, ...PRIORITY_OPTIONS]}
              containerClassName="w-[166px]"
              aria-label="Filtrar por prioridade"
            />
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[10px] font-semibold text-muted transition-colors hover:text-ink"
              >
                Limpar filtros
              </button>
            ) : null}
          </div>
          <div className="hidden items-center gap-1.5 text-[9.5px] text-faint lg:ml-auto lg:flex">
            <GripVertical size={13} />
            Arraste para mudar a etapa · use as setas para navegar
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<SquareKanban size={22} />}
            title={deals.length === 0 ? 'Nenhum negócio no pipeline' : 'Nenhum negócio encontrado'}
            description={
              deals.length === 0
                ? 'Cadastre sua primeira oportunidade para começar a acompanhar o funil.'
                : 'Tente ajustar a busca ou remover alguns filtros para ampliar os resultados.'
            }
            action={
              deals.length === 0 ? (
                <Button variant="accent" size="sm" onClick={() => openNew()}>
                  <Plus size={14} />
                  Novo negócio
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
          <div className="card flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="grid h-8 w-8 flex-none place-items-center rounded-[9px]"
                style={{ color: 'var(--accent-ink)', backgroundColor: 'var(--accent-soft)' }}
              >
                <SquareKanban size={15} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-ink">Funil de negócios</p>
                <p className="text-[9px] text-faint">
                  {filtered.length} negócios · {DEAL_STAGES.length} etapas · arraste para mover
                </p>
              </div>
            </div>

            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2 sm:flex-nowrap">
              <div className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto">
                {DEAL_STAGES.map((stage) => {
                  const stageMeta = DEAL_STAGE_META[stage]
                  const stageTone = TONE_STYLES[stageMeta.tone]
                  const isActive = boardScroll.active === stage
                  return (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => jumpToStage(stage)}
                      aria-label={`Ir para a etapa ${stageMeta.label}`}
                      className={cn(
                        'flex flex-none items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[9px] font-semibold transition-colors',
                        isActive ? 'text-ink' : 'text-muted hover:text-ink',
                      )}
                      style={isActive ? { backgroundColor: stageTone.bg, color: stageTone.color } : undefined}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: stageTone.color }} />
                      {stageMeta.label}
                      <span className="tabular-nums opacity-70">{grouped[stage].length}</span>
                    </button>
                  )
                })}
              </div>
              <div className="flex flex-none items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollBoard(-1)}
                  disabled={!boardScroll.left}
                  aria-label="Ver etapas anteriores"
                  className="grid h-7 w-7 place-items-center rounded-[8px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollBoard(1)}
                  disabled={!boardScroll.right}
                  aria-label="Ver próximas etapas"
                  className="grid h-7 w-7 place-items-center rounded-[8px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>

          <div className="relative">
            <div
              ref={boardRef}
              role="region"
              aria-label="Negócios por etapa"
              tabIndex={0}
              onScroll={syncBoardScroll}
              onDragOver={autoScrollWhileDragging}
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight') {
                  event.preventDefault()
                  scrollBoard(1)
                } else if (event.key === 'ArrowLeft') {
                  event.preventDefault()
                  scrollBoard(-1)
                }
              }}
              className="kanban-board relative flex items-start gap-3 overflow-x-auto pb-3"
            >
              {DEAL_STAGES.map((stage) => {
                const meta = DEAL_STAGE_META[stage]
                const tone = TONE_STYLES[meta.tone]
                const items = grouped[stage]
                const total = items.reduce((sum, deal) => sum + deal.value, 0)
                const share = boardTotal ? (total / boardTotal) * 100 : 0
                const isOver = dragOverStage === stage
                return (
                  <div
                    key={stage}
                    data-stage-column={stage}
                    onDragOver={(event) => {
                      event.preventDefault()
                      event.dataTransfer.dropEffect = 'move'
                      setDragOverStage(stage)
                    }}
                    onDragLeave={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                        setDragOverStage((current) => (current === stage ? null : current))
                      }
                    }}
                    onDrop={(event) => onDrop(event, stage)}
                    className={cn(
                      'flex w-[272px] flex-none flex-col rounded-[13px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] p-2 transition-all duration-200 sm:w-[286px]',
                      isOver && 'border-[color:var(--accent-border)] bg-[color:var(--accent-soft)]',
                    )}
                  >
                    <div className="relative flex items-center gap-2 px-1.5 py-1.5">
                      <span
                        className="absolute bottom-2 left-0 top-2 w-[3px] rounded-full"
                        style={{ background: tone.color }}
                      />
                      <span className="ml-1.5 min-w-0 flex-1 truncate text-[11px] font-semibold text-ink">
                        {meta.label}
                      </span>
                      <span
                        className="rounded-[5px] px-1.5 py-0.5 text-[9px] font-bold tabular-nums"
                        style={{ color: tone.color, backgroundColor: tone.bg }}
                      >
                        {items.length}
                      </span>
                      <button
                        type="button"
                        aria-label={`Novo negócio em ${meta.label}`}
                        onClick={() => openNew(stage)}
                        className="grid h-6 w-6 flex-none place-items-center rounded-[6px] text-faint transition-colors hover:bg-[color:var(--hover)] hover:text-ink"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between px-1.5 pb-1.5 text-[9px] text-faint">
                      <span className="font-medium tabular-nums">{formatCurrencyShort(total)}</span>
                      <span>{Math.round(share)}% do valor</span>
                    </div>
                    <div className="mx-1.5 mb-2 h-1 overflow-hidden rounded-full bg-[color:var(--line)]">
                      <div
                        className="h-full rounded-full transition-[width] duration-300"
                        style={{ width: `${share}%`, background: tone.color }}
                      />
                    </div>

                    <div className="flex min-h-[120px] max-h-[580px] flex-col gap-2 overflow-y-auto px-0.5 pb-1">
                  {items.map((deal) => {
                    const priority = PRIORITY_META[deal.priority]
                    return (
                      <article
                        key={deal.id}
                        draggable
                        onDragStart={(event) => onDragStart(event, deal)}
                        onDragEnd={() => {
                          setDraggingId(null)
                          setDragOverStage(null)
                        }}
                        onClick={() => setDrawerId(deal.id)}
                        className={cn(
                          'card-flat group cursor-grab border border-transparent p-3 transition-all duration-200 hover:-translate-y-px hover:border-[color:var(--accent-border)] active:cursor-grabbing',
                          draggingId === deal.id && 'opacity-40',
                        )}
                      >
                        <div className="flex items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-[11px] font-semibold leading-snug text-ink">
                              {deal.title}
                            </p>
                            <p className="mt-0.5 truncate text-[9.5px] text-muted">{deal.company}</p>
                          </div>
                          <span
                            className="mt-0.5 flex flex-none items-center gap-1 rounded-full px-1.5 py-0.5 text-[8px] font-semibold"
                            style={{
                              color: `var(--${priority.tone}-ink)`,
                              backgroundColor: `var(--${priority.tone}-soft)`,
                            }}
                            title={`Prioridade ${priority.label.toLowerCase()}`}
                          >
                            <span
                              className="h-1 w-1 rounded-full"
                              style={{ background: `var(--${priority.tone}-ink)` }}
                            />
                            {priority.label}
                          </span>
                        </div>

                        <p className="mt-2.5 text-[13px] font-semibold tabular-nums tracking-[-0.02em] text-ink">
                          {formatCurrencyShort(deal.value)}
                        </p>

                        <div className="mt-2 flex items-center gap-1.5">
                          <Avatar name={deal.owner} size={19} />
                          <span className="min-w-0 flex-1 truncate text-[9px] text-muted">
                            {deal.owner}
                          </span>
                          {deal.notes.length > 0 ? (
                            <span className="flex items-center gap-0.5 text-[8.5px] text-faint">
                              <MessageSquare size={9} />
                              {deal.notes.length}
                            </span>
                          ) : null}
                          <span className="flex-none text-[8.5px] text-faint">
                            {relativeTime(deal.lastInteraction)}
                          </span>
                        </div>
                      </article>
                    )
                  })}

                  {items.length === 0 ? (
                    <div
                      className={cn(
                        'grid flex-1 place-items-center rounded-[9px] border border-dashed border-[color:var(--line-strong)] px-3 py-6 text-center transition-colors',
                        isOver && 'border-[color:var(--accent-border)]',
                      )}
                    >
                      <p className="text-[9px] leading-relaxed text-faint">
                        {isOver ? 'Solte para mover' : 'Nenhum negócio nesta etapa'}
                      </p>
                    </div>
                  ) : null}
                    </div>
                  </div>
                )
              })}
            </div>

            <div
              className={cn(
                'pointer-events-none absolute bottom-3 left-0 top-0 w-6 bg-gradient-to-r from-[color:var(--bg)] to-transparent transition-opacity',
                !boardScroll.left && 'opacity-0',
              )}
            />
            <div
              className={cn(
                'pointer-events-none absolute bottom-3 right-0 top-0 w-6 bg-gradient-to-l from-[color:var(--bg)] to-transparent transition-opacity',
                !boardScroll.right && 'opacity-0',
              )}
            />
          </div>
        </>
      )}

      <DealFormModal
        open={formOpen}
        deal={formDeal}
        initialStage={formStage}
        onClose={() => {
          setFormOpen(false)
          setFormDeal(null)
        }}
      />

      <DealDrawer
        deal={drawerDeal}
        open={Boolean(drawerDeal)}
        onClose={() => setDrawerId(null)}
        onEdit={(deal) => {
          setDrawerId(null)
          openEdit(deal)
        }}
        onDelete={(deal) => {
          setDrawerId(null)
          setDeleteTarget(deal)
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir negócio"
        description={`Tem certeza que deseja excluir ${deleteTarget?.title ?? 'este negócio'}? Essa ação não pode ser desfeita.`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteDeal(deleteTarget.id)
          toast({
            title: 'Negócio excluído',
            description: `${deleteTarget.company} foi removido do pipeline.`,
            tone: 'success',
          })
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
