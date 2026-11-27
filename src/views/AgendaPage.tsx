import { useEffect, useMemo, useState } from 'react'
import { useLocation, useSearchParams } from '@/lib/next-router-compat'
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Ellipsis,
  List,
  MapPin,
  Pencil,
  Plus,
  Table2,
  Trash,
  Users,
} from 'lucide-react'
import type { Appointment, AppointmentType } from '../types'
import {
  APPOINTMENT_TYPE_META,
  APPOINTMENT_TYPES,
  TONE_STYLES,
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
import { EmptyState } from '../components/ui/EmptyState'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { AppointmentModal } from './agenda/AppointmentModal'
import {
  WEEKDAYS_SHORT,
  addDays,
  addMonths,
  dateKey,
  formatLongDate,
  formatMonthYear,
  formatShortDate,
  formatWeekday,
  getMonthMatrix,
  isToday,
  parseDate,
  startOfDay,
  startOfWeek,
} from '../utils/date'
import { cn } from '../utils/cn'

type ViewMode = 'mes' | 'semana' | 'lista'

const typeOptions = [
  { value: 'todos', label: 'Todos os tipos' },
  ...APPOINTMENT_TYPES.map((type) => ({
    value: type,
    label: APPOINTMENT_TYPE_META[type].label,
  })),
]

export function AgendaPage() {
  const { appointments, deleteAppointment } = useAppData()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()

  const [view, setView] = useState<ViewMode>('mes')
  const [cursor, setCursor] = useState(() => new Date())
  const [selectedKey, setSelectedKey] = useState(() => dateKey(new Date()))
  const [query, setQuery] = useState('')
  const [ownerFilter, setOwnerFilter] = useState('todos')
  const [typeFilter, setTypeFilter] = useState<'todos' | AppointmentType>('todos')

  const [formOpen, setFormOpen] = useState(false)
  const [formAppointment, setFormAppointment] = useState<Appointment | null>(null)
  const [formDate, setFormDate] = useState(() => dateKey(new Date()))
  const [formContact, setFormContact] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null)

  useEffect(() => {
    if (searchParams.get('novo') === '1') {
      const state = location.state as { contactName?: string } | null
      setFormAppointment(null)
      setFormDate(selectedKey)
      setFormContact(state?.contactName ?? '')
      setFormOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('novo')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams, selectedKey, location.state])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return appointments
      .filter((appointment) => {
        const matchesTerm =
          !term ||
          `${appointment.title} ${appointment.contactName} ${appointment.company ?? ''}`
            .toLowerCase()
            .includes(term)
        const matchesOwner = ownerFilter === 'todos' || appointment.owner === ownerFilter
        const matchesType = typeFilter === 'todos' || appointment.type === typeFilter
        return matchesTerm && matchesOwner && matchesType
      })
      .sort((a, b) => parseDate(a.date).getTime() - parseDate(b.date).getTime())
  }, [appointments, query, ownerFilter, typeFilter])

  const byDay = useMemo(() => {
    const map = new Map<string, Appointment[]>()
    filtered.forEach((appointment) => {
      const key = dateKey(parseDate(appointment.date))
      const list = map.get(key) ?? []
      list.push(appointment)
      map.set(key, list)
    })
    return map
  }, [filtered])

  const hasFilters =
    query.trim().length > 0 || ownerFilter !== 'todos' || typeFilter !== 'todos'

  const today = new Date()
  const todayKey = dateKey(today)
  const weekStart = startOfWeek(today)
  const weekEnd = addDays(weekStart, 6)
  const nextWeekEnd = addDays(startOfDay(today), 7)

  const stats = useMemo(() => {
    const todayCount = filtered.filter(
      (appointment) => dateKey(parseDate(appointment.date)) === todayKey,
    ).length
    const weekItems = filtered.filter((appointment) => {
      const date = startOfDay(parseDate(appointment.date))
      return date >= weekStart && date <= weekEnd
    })
    const next7 = filtered.filter((appointment) => {
      const date = startOfDay(parseDate(appointment.date))
      return date >= startOfDay(today) && date < nextWeekEnd
    }).length
    const hours = weekItems.reduce((sum, appointment) => {
      const [sh, sm] = appointment.start.split(':').map(Number)
      const [eh, em] = appointment.end.split(':').map(Number)
      return sum + Math.max(0, eh * 60 + em - (sh * 60 + sm)) / 60
    }, 0)
    return { todayCount, weekCount: weekItems.length, next7, hours }
  }, [filtered, todayKey, weekStart, weekEnd, nextWeekEnd, today])

  const selectedDate = parseDate(selectedKey)
  const dayAppointments = byDay.get(selectedKey) ?? []

  const monthDays = useMemo(() => getMonthMatrix(cursor), [cursor])
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(cursor), index)),
    [cursor],
  )

  const listGroups = useMemo(() => {
    const groups = new Map<string, Appointment[]>()
    filtered.forEach((appointment) => {
      const key = dateKey(parseDate(appointment.date))
      const list = groups.get(key) ?? []
      list.push(appointment)
      groups.set(key, list)
    })
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b))
  }, [filtered])

  const shift = (direction: number) => {
    if (view === 'semana') {
      setCursor((current) => addDays(current, direction * 7))
      return
    }
    setCursor((current) => addMonths(current, direction))
  }

  const goToday = () => {
    setCursor(new Date())
    setSelectedKey(todayKey)
  }

  const clearFilters = () => {
    setQuery('')
    setOwnerFilter('todos')
    setTypeFilter('todos')
  }

  const openNew = (date = selectedKey) => {
    setFormAppointment(null)
    setFormDate(date)
    setFormContact('')
    setFormOpen(true)
  }

  const openEdit = (appointment: Appointment) => {
    setFormAppointment(appointment)
    setFormDate(dateKey(parseDate(appointment.date)))
    setFormContact('')
    setFormOpen(true)
  }

  const periodLabel =
    view === 'semana'
      ? `${formatShortDate(weekDays[0])} – ${formatShortDate(weekDays[6])}`
      : view === 'lista'
        ? 'Agenda completa'
        : formatMonthYear(cursor)

  const statsCards = [
    { label: 'Compromissos hoje', value: stats.todayCount, icon: CalendarDays, tone: 'accent' },
    { label: 'Nesta semana', value: stats.weekCount, icon: Clock, tone: 'violet' },
    { label: 'Próximos 7 dias', value: stats.next7, icon: CalendarPlus, tone: 'warning' },
    {
      label: 'Horas na semana',
      value: `${stats.hours.toFixed(1).replace('.', ',')} h`,
      icon: Users,
      tone: 'success',
    },
  ]

  const renderAppointmentChip = (appointment: Appointment) => {
    const meta = APPOINTMENT_TYPE_META[appointment.type]
    const styles = TONE_STYLES[meta.tone]
    return (
      <span
        key={appointment.id}
        role="button"
        tabIndex={0}
        onClick={(event) => {
          event.stopPropagation()
          openEdit(appointment)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            event.stopPropagation()
            openEdit(appointment)
          }
        }}
        className="flex cursor-pointer items-center gap-1 truncate rounded-[5px] px-1.5 py-[3px] text-[8.5px] font-semibold transition-opacity hover:opacity-75"
        style={{ color: styles.color, backgroundColor: styles.bg }}
        title={`${appointment.start} · ${appointment.title}`}
      >
        <span className="h-1 w-1 flex-none rounded-full" style={{ background: styles.color }} />
        <span className="flex-none tabular-nums">{appointment.start}</span>
        <span className="truncate">{appointment.title}</span>
      </span>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Agendamentos"
        subtitle="Organize reuniões, ligações e entregas em uma agenda única para todo o time."
        actions={
          <>
            <SegmentedControl
              options={[
                { value: 'mes', label: 'Mês', icon: <CalendarDays size={13} /> },
                { value: 'semana', label: 'Semana', icon: <Table2 size={13} /> },
                { value: 'lista', label: 'Lista', icon: <List size={13} /> },
              ]}
              value={view}
              onChange={setView}
              ariaLabel="Visualização da agenda"
            />
            <Button variant="accent" onClick={() => openNew()}>
              <Plus size={15} />
              Novo agendamento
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
            </div>
          </div>
        ))}
      </div>

      <div className="card flex flex-col gap-3 p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shift(-1)}
              aria-label="Período anterior"
              className="icon-btn icon-btn-sm"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              onClick={() => shift(1)}
              aria-label="Próximo período"
              className="icon-btn icon-btn-sm"
            >
              <ChevronRight size={15} />
            </button>
            <Button variant="soft" size="sm" onClick={goToday}>
              Hoje
            </Button>
            <p className="ml-1 truncate text-[12px] font-semibold text-ink">{periodLabel}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Buscar compromisso ou contato…"
              className="sm:max-w-[250px]"
            />
            <Select
              value={ownerFilter}
              onChange={(event) => setOwnerFilter(event.target.value)}
              options={[
                { value: 'todos', label: 'Todos os responsáveis' },
                ...owners.map((owner) => ({ value: owner, label: owner })),
              ]}
              containerClassName="w-[164px]"
              aria-label="Filtrar por responsável"
            />
            <Select
              value={typeFilter}
              onChange={(event) =>
                setTypeFilter(event.target.value as 'todos' | AppointmentType)
              }
              options={typeOptions}
              containerClassName="w-[142px]"
              aria-label="Filtrar por tipo"
            />
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[10px] font-semibold text-muted transition-colors hover:text-ink"
              >
                Limpar
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {view === 'mes' ? (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
          <div className="card overflow-hidden p-3 sm:p-4">
            <div className="min-w-[640px] overflow-x-auto no-scrollbar">
              <div className="grid grid-cols-7 gap-1">
                {WEEKDAYS_SHORT.map((weekday) => (
                  <div
                    key={weekday}
                    className="pb-2 text-center text-[9px] font-semibold uppercase tracking-[0.1em] text-faint"
                  >
                    {weekday}
                  </div>
                ))}
                {monthDays.map((day) => {
                  const items = byDay.get(day.key) ?? []
                  const selected = day.key === selectedKey
                  return (
                    <div
                      key={day.key}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedKey(day.key)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          setSelectedKey(day.key)
                        }
                      }}
                      className={cn(
                        'min-h-[92px] cursor-pointer rounded-[9px] border border-transparent p-1.5 transition-all duration-150',
                        day.inMonth ? 'bg-[color:var(--surface-soft)]' : 'opacity-45',
                        selected
                          ? 'border-[color:var(--accent-border)] bg-[color:var(--bg)] shadow-[var(--shadow-in-sm)]'
                          : 'hover:bg-[color:var(--hover)]',
                        isToday(day.date) && !selected && 'border-[color:var(--line-strong)]',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            'grid h-[19px] w-[19px] place-items-center rounded-full text-[9.5px] font-semibold tabular-nums',
                            isToday(day.date)
                              ? 'bg-[color:var(--accent)] text-white'
                              : selected
                                ? 'text-ink'
                                : 'text-muted',
                          )}
                        >
                          {day.date.getDate()}
                        </span>
                        {items.length > 0 ? (
                          <span className="text-[8px] font-semibold text-faint">{items.length}</span>
                        ) : null}
                      </div>

                      <div className="mt-1 space-y-0.5">
                        {items.slice(0, 2).map((appointment) => (
                          <div key={appointment.id} className="hidden sm:block">
                            {renderAppointmentChip(appointment)}
                          </div>
                        ))}
                        <div className="flex flex-wrap gap-0.5 sm:hidden">
                          {items.slice(0, 4).map((appointment) => {
                            const meta = APPOINTMENT_TYPE_META[appointment.type]
                            return (
                              <span
                                key={appointment.id}
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ background: TONE_STYLES[meta.tone].color }}
                              />
                            )
                          })}
                        </div>
                        {items.length > 2 ? (
                          <p className="hidden pl-1 text-[8px] font-semibold text-faint sm:block">
                            +{items.length - 2} compromissos
                          </p>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="card flex flex-col p-4 xl:sticky xl:top-[84px]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-faint">
                  Agenda do dia
                </p>
                <p className="mt-1 text-[13px] font-semibold text-ink">
                  {formatLongDate(selectedDate)}
                </p>
                <p className="mt-0.5 text-[10px] text-muted">
                  {dayAppointments.length}{' '}
                  {dayAppointments.length === 1 ? 'compromisso' : 'compromissos'}
                </p>
              </div>
              <Button variant="soft" size="sm" onClick={() => openNew(selectedKey)}>
                <Plus size={12} />
                Novo
              </Button>
            </div>

            <div className="mt-4 flex-1 space-y-2">
              {dayAppointments.length === 0 ? (
                <EmptyState
                  icon={<CalendarDays size={19} />}
                  title="Dia livre"
                  description="Nenhum compromisso para esta data. Aproveite para planejar a próxima ação."
                  action={
                    <Button variant="soft" size="sm" onClick={() => openNew(selectedKey)}>
                      <Plus size={13} />
                      Agendar
                    </Button>
                  }
                />
              ) : (
                dayAppointments.map((appointment) => {
                  const meta = APPOINTMENT_TYPE_META[appointment.type]
                  const styles = TONE_STYLES[meta.tone]
                  return (
                    <div
                      key={appointment.id}
                      className="group flex items-start gap-2.5 rounded-[10px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] p-2.5 transition-colors hover:bg-[color:var(--hover)]"
                    >
                      <div className="w-[42px] flex-none text-center">
                        <p className="text-[11px] font-semibold tabular-nums text-ink">
                          {appointment.start}
                        </p>
                        <p className="text-[8.5px] tabular-nums text-faint">{appointment.end}</p>
                      </div>
                      <span
                        className="mt-0.5 h-8 w-[3px] flex-none rounded-full"
                        style={{ background: styles.color }}
                      />
                      <button
                        type="button"
                        onClick={() => openEdit(appointment)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-[10.5px] font-semibold text-ink">
                          {appointment.title}
                        </p>
                        <p className="mt-0.5 truncate text-[9.5px] text-muted">
                          {appointment.company ?? appointment.contactName}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[8.5px] text-faint">
                          <span style={{ color: styles.color }}>{meta.label}</span>
                          {appointment.location ? (
                            <span className="flex items-center gap-0.5">
                              <MapPin size={8} />
                              {appointment.location}
                            </span>
                          ) : null}
                        </div>
                      </button>
                      <div className="flex flex-none flex-col gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => openEdit(appointment)}
                          aria-label="Editar compromisso"
                          className="grid h-6 w-6 place-items-center rounded-[5px] text-faint transition-colors hover:bg-[color:var(--hover)] hover:text-ink"
                        >
                          <Pencil size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(appointment)}
                          aria-label="Excluir compromisso"
                          className="grid h-6 w-6 place-items-center rounded-[5px] text-faint transition-colors hover:text-[color:var(--danger-ink)]"
                        >
                          <Trash size={11} />
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      ) : null}

      {view === 'semana' ? (
        <div className="card overflow-hidden p-3 sm:p-4">
          <div className="overflow-x-auto no-scrollbar">
            <div className="grid min-w-[840px] grid-cols-7 gap-2">
              {weekDays.map((day) => {
                const key = dateKey(day)
                const items = byDay.get(key) ?? []
                return (
                  <div
                    key={key}
                    className={cn(
                      'flex min-h-[360px] flex-col rounded-[10px] border border-transparent p-1.5',
                      isToday(day) ? 'border-[color:var(--accent-border)] bg-[color:var(--bg)]' : 'bg-[color:var(--surface-soft)]',
                    )}
                  >
                    <div className="flex items-center justify-between px-0.5 pb-2">
                      <div>
                        <p className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-faint">
                          {formatWeekday(day)}
                        </p>
                        <p
                          className={cn(
                            'mt-0.5 grid h-[23px] w-[23px] place-items-center rounded-full text-[11px] font-semibold tabular-nums',
                            isToday(day)
                              ? 'bg-[color:var(--accent)] text-white'
                              : 'text-ink',
                          )}
                        >
                          {day.getDate()}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Novo agendamento em ${formatShortDate(day)}`}
                        onClick={() => openNew(key)}
                        className="grid h-6 w-6 place-items-center rounded-[6px] text-faint transition-colors hover:bg-[color:var(--hover)] hover:text-ink"
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    <div className="flex flex-1 flex-col gap-1.5">
                      {items.map((appointment) => {
                        const meta = APPOINTMENT_TYPE_META[appointment.type]
                        const styles = TONE_STYLES[meta.tone]
                        return (
                          <button
                            key={appointment.id}
                            type="button"
                            draggable={false}
                            onClick={() => openEdit(appointment)}
                            className="rounded-[8px] border border-[color:var(--line)] bg-[color:var(--bg)] p-2 text-left shadow-[var(--shadow-xs)] transition-transform hover:-translate-y-0.5"
                            style={{ borderLeft: `3px solid ${styles.color}` }}
                          >
                            <p className="text-[9px] font-semibold tabular-nums text-muted">
                              {appointment.start}–{appointment.end}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-[10px] font-semibold leading-snug text-ink">
                              {appointment.title}
                            </p>
                            <p className="mt-0.5 truncate text-[8.5px] text-muted">
                              {appointment.company ?? appointment.contactName}
                            </p>
                            <div className="mt-1.5 flex items-center gap-1">
                              <Avatar name={appointment.owner} size={15} />
                              <span className="truncate text-[8px] text-faint">
                                {appointment.owner}
                              </span>
                            </div>
                          </button>
                        )
                      })}
                      {items.length === 0 ? (
                        <div className="grid flex-1 place-items-center rounded-[8px] border border-dashed border-[color:var(--line-strong)]">
                          <span className="text-[8.5px] text-faint">Livre</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      ) : null}

      {view === 'lista' ? (
        filtered.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={<CalendarDays size={22} />}
              title="Nenhum compromisso encontrado"
              description="Ajuste a busca ou crie um novo agendamento para começar."
              action={
                <Button variant="accent" size="sm" onClick={() => openNew()}>
                  <Plus size={14} />
                  Novo agendamento
                </Button>
              }
            />
          </div>
        ) : (
          <div className="space-y-3">
            {listGroups.map(([key, items]) => {
              const date = parseDate(key)
              return (
                <section key={key} className="card overflow-hidden">
                  <div className="flex items-center gap-3 border-b border-[color:var(--line)] px-4 py-3">
                    <div
                      className={cn(
                        'grid h-10 w-10 flex-none place-items-center rounded-[9px] text-center',
                        isToday(date)
                          ? 'bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]'
                          : 'bg-[color:var(--bg)] text-ink shadow-[var(--shadow-in-sm)]',
                      )}
                    >
                      <span className="text-[14px] font-semibold leading-none tabular-nums">
                        {date.getDate()}
                      </span>
                      <span className="mt-0.5 text-[7.5px] font-semibold uppercase tracking-wide text-faint">
                        {formatShortDate(date).split(' ')[1]}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-semibold text-ink">
                        {formatLongDate(date)}
                      </p>
                      <p className="text-[9.5px] text-muted">
                        {items.length} {items.length === 1 ? 'compromisso' : 'compromissos'} ·{' '}
                        {formatWeekday(date)}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => openNew(key)}>
                      <Plus size={12} />
                      <span className="hidden sm:inline">Adicionar</span>
                    </Button>
                  </div>

                  <div className="divide-y divide-[color:var(--line)]">
                    {items.map((appointment) => {
                      const meta = APPOINTMENT_TYPE_META[appointment.type]
                      const styles = TONE_STYLES[meta.tone]
                      return (
                        <div
                          key={appointment.id}
                          onClick={() => openEdit(appointment)}
                          className="flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-[color:var(--hover)]"
                        >
                          <div className="w-[58px] flex-none">
                            <p className="text-[11px] font-semibold tabular-nums text-ink">
                              {appointment.start}
                            </p>
                            <p className="text-[8.5px] tabular-nums text-faint">
                              {appointment.end}
                            </p>
                          </div>
                          <span
                            className="h-8 w-[3px] flex-none rounded-full"
                            style={{ background: styles.color }}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11.5px] font-semibold text-ink">
                              {appointment.title}
                            </p>
                            <p className="mt-0.5 truncate text-[9.5px] text-muted">
                              {appointment.contactName}
                              {appointment.company ? ` · ${appointment.company}` : ''}
                            </p>
                          </div>
                          <Badge tone={meta.tone} className="hidden sm:inline-flex">
                            {meta.label}
                          </Badge>
                          <span className="hidden min-w-[120px] items-center gap-1.5 lg:flex">
                            <Avatar name={appointment.owner} size={20} />
                            <span className="truncate text-[9.5px] text-muted">
                              {appointment.owner}
                            </span>
                          </span>
                          <span className="hidden min-w-[100px] items-center gap-1 text-[9.5px] text-faint xl:flex">
                            <MapPin size={10} />
                            <span className="truncate">{appointment.location ?? '—'}</span>
                          </span>
                          <div onClick={(event) => event.stopPropagation()}>
                            <Dropdown
                              triggerLabel="Ações do agendamento"
                              triggerClassName="icon-btn icon-btn-sm icon-btn-ghost"
                              panelClassName="w-[164px]"
                              trigger={<Ellipsis size={15} />}
                            >
                              {(close) => (
                                <>
                                  <DropdownItem
                                    icon={<Pencil size={13} />}
                                    onClick={() => {
                                      close()
                                      openEdit(appointment)
                                    }}
                                  >
                                    Editar
                                  </DropdownItem>
                                  <DropdownItem
                                    icon={<Trash size={13} />}
                                    danger
                                    onClick={() => {
                                      close()
                                      setDeleteTarget(appointment)
                                    }}
                                  >
                                    Excluir
                                  </DropdownItem>
                                </>
                              )}
                            </Dropdown>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        )
      ) : null}

      <AppointmentModal
        open={formOpen}
        appointment={formAppointment}
        defaultDate={formDate}
        defaultContact={formContact}
        onClose={() => {
          setFormOpen(false)
          setFormAppointment(null)
          setFormContact('')
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir agendamento"
        description={`Tem certeza que deseja excluir ${deleteTarget?.title ?? 'este compromisso'}? Essa ação não pode ser desfeita.`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteAppointment(deleteTarget.id)
          toast({
            title: 'Agendamento excluído',
            description: `${deleteTarget.title} foi removido da agenda.`,
            tone: 'success',
          })
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
