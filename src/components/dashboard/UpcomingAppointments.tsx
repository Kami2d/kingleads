import { useNavigate } from '@/lib/next-router-compat'
import { ArrowRight, CalendarDays, Clock, MapPin } from 'lucide-react'
import type { Appointment } from '../../types'
import { APPOINTMENT_TYPE_META } from '../../data/catalog'
import { Badge } from '../ui/Badge'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { formatShortDate, startOfDay } from '../../utils/date'
import { parseDate } from '../../utils/date'

export function UpcomingAppointments({ appointments }: { appointments: Appointment[] }) {
  const navigate = useNavigate()
  const today = startOfDay(new Date()).getTime()
  const upcoming = appointments
    .filter((appointment) => parseDate(appointment.date).getTime() >= today)
    .sort((a, b) => parseDate(a.date).getTime() - parseDate(b.date).getTime())
    .slice(0, 4)

  if (upcoming.length === 0) {
    return (
      <EmptyState
        icon={<CalendarDays size={20} />}
        title="Agenda livre"
        description="Nenhum compromisso futuro encontrado para o período."
      />
    )
  }

  return (
    <div className="space-y-2">
      {upcoming.map((appointment) => {
        const meta = APPOINTMENT_TYPE_META[appointment.type]
        const date = parseDate(appointment.date)
        return (
          <button
            key={appointment.id}
            type="button"
            onClick={() => navigate('/agendamentos')}
            className="group flex w-full items-center gap-3 rounded-[10px] border border-transparent px-2 py-2 text-left transition-colors hover:border-[color:var(--line)] hover:bg-[color:var(--hover)]"
          >
            <span className="grid h-[42px] w-[42px] flex-none place-items-center rounded-[9px] bg-[color:var(--bg)] text-center shadow-[var(--shadow-in-sm)]">
              <span className="text-[14px] font-semibold leading-none text-ink">
                {String(date.getDate()).padStart(2, '0')}
              </span>
              <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-wide text-faint">
                {formatShortDate(date).split(' ')[1]}
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate text-[11.5px] font-semibold text-ink">
                  {appointment.title}
                </span>
                <Badge tone={meta.tone} className="hidden sm:inline-flex">
                  {meta.label}
                </Badge>
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[9.5px] text-muted">
                <span className="flex items-center gap-1">
                  <Clock size={10} />
                  {appointment.start}–{appointment.end}
                </span>
                <span className="truncate">{appointment.company ?? appointment.contactName}</span>
                {appointment.location ? (
                  <span className="hidden items-center gap-1 sm:flex">
                    <MapPin size={10} />
                    {appointment.location}
                  </span>
                ) : null}
              </span>
            </span>
            <Avatar name={appointment.contactName} size={26} className="hidden sm:inline-flex" />
            <ArrowRight
              size={14}
              className="flex-none text-faint opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100"
            />
          </button>
        )
      })}
      <div className="pt-1">
        <Button
          variant="ghost"
          size="sm"
          className="w-full text-[10.5px] text-muted"
          onClick={() => navigate('/agendamentos')}
        >
          Ver agenda completa
          <ArrowRight size={12} />
        </Button>
      </div>
    </div>
  )
}
