const shortDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
})

const longDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})

const weekdayFormatter = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })

const monthFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })

export const WEEKDAYS_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

export function parseDate(iso: string) {
  const local = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00` : iso
  const date = new Date(local)
  return Number.isNaN(date.getTime()) ? new Date() : date
}

export function startOfDay(date: Date) {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}

export function addDays(date: Date, amount: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + amount)
  return next
}

export function addMonths(date: Date, amount: number) {
  const next = new Date(date)
  next.setMonth(next.getMonth() + amount, 1)
  return next
}

export function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function isToday(date: Date) {
  return isSameDay(date, new Date())
}

export function dateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatShortDate(value: string | Date) {
  const date = typeof value === 'string' ? parseDate(value) : value
  return shortDateFormatter.format(date).replace('.', '')
}

export function formatLongDate(value: string | Date) {
  const date = typeof value === 'string' ? parseDate(value) : value
  return longDateFormatter.format(date)
}

export function formatMonthYear(value: Date) {
  const label = monthFormatter.format(value)
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function formatWeekday(value: Date) {
  return weekdayFormatter.format(value).replace('.', '')
}

export function formatTime(value: string | Date) {
  const date = typeof value === 'string' ? parseDate(value) : value
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

export function formatDateTime(value: string | Date) {
  const date = typeof value === 'string' ? parseDate(value) : value
  return `${formatShortDate(date)} · ${formatTime(date)}`
}

export function relativeTime(value: string | Date) {
  const date = typeof value === 'string' ? parseDate(value) : value
  const diff = Date.now() - date.getTime()
  const minutes = Math.round(diff / 60000)

  if (minutes < 1) return 'agora'
  if (minutes < 60) return `há ${minutes} min`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `há ${hours} h`
  const days = Math.round(hours / 24)
  if (days === 1) return 'ontem'
  if (days < 30) return `há ${days} dias`
  const months = Math.round(days / 30)
  if (months < 12) return `há ${months} ${months === 1 ? 'mês' : 'meses'}`
  return `há ${Math.round(months / 12)} ano(s)`
}

export function toDateInput(value: string | Date) {
  const date = typeof value === 'string' ? parseDate(value) : value
  return dateKey(date)
}

export function combineDateAndTime(date: string | Date, time: string) {
  const base = typeof date === 'string' && date.length === 10 ? new Date(`${date}T00:00:00`) : new Date(date)
  const [hours, minutes] = time.split(':').map(Number)
  base.setHours(hours || 0, minutes || 0, 0, 0)
  return base.toISOString()
}

export function daysFromNow(amount: number, time = '10:00') {
  const date = addDays(new Date(), amount)
  return combineDateAndTime(date, time)
}

export function daysBetween(a: Date, b: Date) {
  const diff = startOfDay(b).getTime() - startOfDay(a).getTime()
  return Math.round(diff / 86_400_000)
}

export function isPastDay(date: Date) {
  return startOfDay(date).getTime() < startOfDay(new Date()).getTime()
}

export function startOfWeek(date: Date) {
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  return addDays(startOfDay(date), diff)
}

export interface CalendarDay {
  date: Date
  key: string
  inMonth: boolean
  isToday: boolean
}

export function getMonthMatrix(reference: Date): CalendarDay[] {
  const firstOfMonth = new Date(reference.getFullYear(), reference.getMonth(), 1)
  const start = startOfWeek(firstOfMonth)
  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(start, index)
    return {
      date,
      key: dateKey(date),
      inMonth: date.getMonth() === reference.getMonth(),
      isToday: isSameDay(date, new Date()),
    }
  })
}

export function getMonthLabelSafe(reference: Date) {
  return formatMonthYear(reference)
}
