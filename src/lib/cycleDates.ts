const DAY_MS = 86400000

// true = a cycle can only be started on a Thursday (the business standard)
// set to false to test the app on any other day
export const ONLY_START_ON_THURSDAY = true

// can a cycle be started today
export function canStartToday() {
  return !ONLY_START_ON_THURSDAY || new Date().getDay() === 4 // 4 = Thursday
}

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

// "Thu, Dec 3"
export function formatDay(d: Date) {
  return d.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' })
}

// "Thu, Dec 3 to Tue, Dec 8"
export function formatCycle(weekStart: string) {
  const start = parseDay(weekStart)
  return formatDay(start) + ' to ' + formatDay(getCycleEnd(start))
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
  | { kind: 'missing' } // a start day and no cycle open: should be started
  | { kind: 'between'; nextStart: Date } // not a start day and no cycle open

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

  // no open cycle: on a day when a cycle may start, it should be started
  const startDays = ONLY_START_ON_THURSDAY ? [4] : [4, 5, 6, 0]
  if (startDays.includes(today.getDay())) return { kind: 'missing' }
  return { kind: 'between', nextStart: getNextThursday(today) }
}
