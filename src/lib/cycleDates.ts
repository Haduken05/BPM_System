const DAY_MS = 86400000

// A cycle can be started by staff on ANY day (for example after closing one early).
// Only the AUTOMATIC start is tied to Thursday (see System Settings).

// "2026-12-03" becomes a date at midnight (local time)
export function parseDay(text: string) {
  const [y, m, d] = text.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function startOfToday() {
  const t = new Date()
  t.setHours(0, 0, 0, 0)
  return t
}

export function daysBetween(from: Date, to: Date) {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS)
}

// a cycle ends on the first Tuesday after its start day
export function getCycleEnd(start: Date) {
  const end = new Date(start)
  end.setDate(end.getDate() + 1)
  while (end.getDay() !== 2) end.setDate(end.getDate() + 1) // 2 = Tuesday
  return end
}

// next Thursday after today
export function getNextThursday(today: Date) {
  const d = new Date(today)
  d.setDate(d.getDate() + 1)
  while (d.getDay() !== 4) d.setDate(d.getDate() + 1) // 4 = Thursday
  return d
}

// the day the system starts a cycle by itself: today if it is Thursday, else the next Thursday
export function getAutoStartDay() {
  const today = startOfToday()
  return today.getDay() === 4 ? today : getNextThursday(today)
}

// "Thu, Dec 3"
export function formatDay(d: Date) {
  return d.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' })
}

// "Thu, Dec 3 to Tue, Dec 8"
export function formatCycle(weekStart: string) {
  const start = parseDay(weekStart)
  return formatDay(start) + ' to ' + formatDay(getCycleEnd(start))
}

// "Dec 3 - Dec 8" (for small screens)
export function formatCycleShort(weekStart: string) {
  const start = parseDay(weekStart)
  const short = (d: Date) => d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })
  return short(start) + ' - ' + short(getCycleEnd(start))
}

export type CycleState =
  | {
      kind: 'running' | 'ends-tomorrow' | 'ends-today' | 'overdue'
      start: Date
      end: Date
      dayNumber: number
      totalDays: number
      daysLeft: number
    }
  | { kind: 'missing' } // it is Thursday and no cycle is open: staff are warned
  | { kind: 'between'; nextStart: Date } // not Thursday and no cycle is open (staff may still start one)

// where are we in the cycle today
export function getCycleState(weekStart: string | null | undefined): CycleState {
  const today = startOfToday()

  if (weekStart) {
    const start = parseDay(weekStart)
    const end = getCycleEnd(start)
    const daysLeft = daysBetween(today, end)
    const kind =
      daysLeft < 0 ? 'overdue' : daysLeft === 0 ? 'ends-today' : daysLeft === 1 ? 'ends-tomorrow' : 'running'
    return {
      kind,
      start,
      end,
      daysLeft,
      dayNumber: daysBetween(start, today) + 1,
      totalDays: daysBetween(start, end) + 1,
    }
  }

  // no open cycle: on Thursday it should be started (or the system starts it at night)
  if (today.getDay() === 4) return { kind: 'missing' }
  return { kind: 'between', nextStart: getNextThursday(today) }
}
