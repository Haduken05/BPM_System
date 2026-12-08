import { useState } from 'react'
import { formatCycle, getCycleEnd, parseDay, startOfToday } from '../../lib/cycleDates'
import Button from './Button'
import Icon from './Icon'
import Modal from './Modal'

// start as "2026-12-03", closedAt = when it was closed (null while open)
export type PickerWeek = { id: string; start: string; status: string; closedAt: string | null }

type Props = {
  weeks: PickerWeek[]
  value: string // the chosen week id ('' = all weeks)
  onChange: (id: string) => void
  className?: string
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

// the 3 kinds of week and their colors (green, orange, red)
const KINDS = { open: 'Open', recent: 'Just Closed', closed: 'Closed' }

// a date picker for weekly cycles: the calendar shades each cycle, tap a day to pick its week
export default function WeekPicker({ weeks, value, onChange, className = '' }: Props) {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(() => startOfToday()) // any day of the month shown
  const [hover, setHover] = useState('') // the week under the mouse

  // oldest first, with the first and last day of each cycle
  const ranges = weeks
    .map((w) => ({ ...w, from: parseDay(w.start), to: getCycleEnd(parseDay(w.start)) }))
    .sort((a, b) => a.from.getTime() - b.from.getTime())
  const chosen = ranges.find((w) => w.id === value)

  // the one week that was closed last is "just closed"
  const lastClosed = weeks
    .filter((w) => w.status !== 'open')
    .sort((a, b) => (b.closedAt ?? '').localeCompare(a.closedAt ?? ''))[0]
  const kindOf = (w: PickerWeek): keyof typeof KINDS =>
    w.status === 'open' ? 'open' : w.id === lastClosed?.id ? 'recent' : 'closed'

  // open on the month of the chosen week, or the newest one
  function show() {
    setView((chosen ?? ranges[ranges.length - 1])?.from ?? startOfToday())
    setOpen(true)
  }

  function pick(id: string) {
    onChange(id)
    setOpen(false)
    setHover('')
  }

  const year = view.getFullYear()
  const month = view.getMonth()
  const emptyCells = new Date(year, month, 1).getDay()
  const days = Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, n) => new Date(year, month, n + 1))
  const monthName = view.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })
  // the weeks that touch this month
  const inMonth = ranges.filter((w) => w.from <= days[days.length - 1] && w.to >= days[0])

  return (
    <>
      <button type="button" className={('week-trigger ' + className).trim()} onClick={show}>
        <span>{chosen ? formatCycle(chosen.start) : 'All Weeks'}</span>
        <Icon name="calendar" size={20} />
      </button>

      <Modal open={open} title="Choose a Week" onClose={() => setOpen(false)}>
        <div className="week-head">
          <button type="button" className="week-nav" aria-label="Previous month" onClick={() => setView(new Date(year, month - 1, 1))}>
            <Icon name="arrow-left" size={20} />
          </button>
          <strong>{monthName}</strong>
          <button type="button" className="week-nav" aria-label="Next month" onClick={() => setView(new Date(year, month + 1, 1))}>
            <Icon name="arrow-right" size={20} />
          </button>
        </div>

        <div className="week-grid">
          {WEEKDAYS.map((d) => (
            <div key={d} className="week-weekday">
              {d}
            </div>
          ))}
          {Array.from({ length: emptyCells }, (_, n) => (
            <div key={'empty' + n} />
          ))}
          {days.map((day) => {
            // when two cycles share a day, the newer one gets it
            let at = -1
            ranges.forEach((w, n) => {
              if (day >= w.from && day <= w.to) at = n
            })
            const week = ranges[at]
            return (
              <button
                type="button"
                key={day.getDate()}
                className={
                  'week-day' +
                  (week ? ' ' + kindOf(week) + (at % 2 ? ' odd' : '') : '') + // odd = a second shade for neighbors
                  (week && (week.id === value || week.id === hover) ? ' selected' : '') +
                  (day.getTime() === startOfToday().getTime() ? ' today' : '')
                }
                disabled={!week} // no cycle on this day
                aria-label={day.toDateString() + (week ? ', week of ' + formatCycle(week.start) : '')}
                onMouseEnter={() => setHover(week?.id ?? '')}
                onMouseLeave={() => setHover('')}
                onClick={() => week && pick(week.id)}
              >
                {day.getDate()}
              </button>
            )
          })}
        </div>

        {/* what the colors mean */}
        <div className="week-legend">
          {Object.entries(KINDS).map(([kind, label]) => (
            <span key={kind}>
              <i className={kind} />
              {label}
            </span>
          ))}
        </div>

        <div className="week-list">
          {inMonth.length === 0 && <p className="hint">No weeks in this month.</p>}
          {inMonth.map((w) => (
            <button
              type="button"
              key={w.id}
              className={'week-row ' + kindOf(w) + (w.id === value ? ' selected' : '')}
              onClick={() => pick(w.id)}
            >
              <span>{formatCycle(w.start)}</span>
              <small>{KINDS[kindOf(w)]}</small>
            </button>
          ))}
        </div>

        <div className="modal-actions">
          <Button variant="outline" onClick={() => pick('')}>
            All Weeks
          </Button>
          <Button variant="danger" onClick={() => setOpen(false)}>
            Close
          </Button>
        </div>
      </Modal>
    </>
  )
}
