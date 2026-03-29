import { addDays, addMonths, addWeeks, endOfMonth, endOfWeek, format, parseISO, startOfMonth, startOfWeek } from 'date-fns'

function parseDateAtNoon(date: string) {
  return parseISO(`${date}T12:00:00`)
}

export function getTodayInSaoPaulo() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo',
  }).format(new Date())
}

export function normalizeDateParam(date?: string | null) {
  if (!date) return getTodayInSaoPaulo()

  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date)
  return valid ? date : getTodayInSaoPaulo()
}

export function shiftDate(date: string, amount: number, unit: 'day' | 'week' | 'month') {
  const base = parseDateAtNoon(date)

  if (unit === 'day') return format(addDays(base, amount), 'yyyy-MM-dd')
  if (unit === 'week') return format(addWeeks(base, amount), 'yyyy-MM-dd')

  return format(addMonths(base, amount), 'yyyy-MM-dd')
}

export function getRange(date: string, view: 'day' | 'week' | 'month') {
  const base = parseDateAtNoon(date)

  if (view === 'day') {
    return {
      start: format(base, 'yyyy-MM-dd'),
      end: format(base, 'yyyy-MM-dd'),
    }
  }

  if (view === 'week') {
    return {
      start: format(startOfWeek(base, { weekStartsOn: 0 }), 'yyyy-MM-dd'),
      end: format(endOfWeek(base, { weekStartsOn: 0 }), 'yyyy-MM-dd'),
    }
  }

  return {
    start: format(startOfMonth(base), 'yyyy-MM-dd'),
    end: format(endOfMonth(base), 'yyyy-MM-dd'),
  }
}

export function formatPeriodLabel(date: string, view: 'day' | 'week' | 'month') {
  const base = parseDateAtNoon(date)

  if (view === 'day') {
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(base)
  }

  if (view === 'week') {
    const range = getRange(date, 'week')
    const start = parseDateAtNoon(range.start)
    const end = parseDateAtNoon(range.end)

    return `${format(start, 'dd/MM')} a ${format(end, 'dd/MM/yyyy')}`
  }

  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    month: 'long',
    year: 'numeric',
  }).format(base)
}

export function formatDisplayDate(date: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(parseDateAtNoon(date))
}
