import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon'

type Props = {
  value: string // the date as "2026-12-06"
  onChange: (value: string) => void
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

// "2026-12-06" from a year, a month (0 to 11) and a day
function toText(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

// the date text of today (local time)
function today() {
  const now = new Date()
  return toText(now.getFullYear(), now.getMonth(), now.getDate())
}

// the date picker: a big box that shows the date, and a large calendar that opens under it
export default function DatePicker({ value, onChange }: Props) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ left: 0, top: 0, width: 0 })

  // the month shown in the calendar (starts at the chosen date)
  const chosen = value ? new Date(value + 'T00:00:00') : new Date()
  const [view, setView] = useState({ year: chosen.getFullYear(), month: chosen.getMonth() })

  // open under the box
  function show() {
    const box = triggerRef.current?.getBoundingClientRect()
    if (box) {
      const width = Math.max(box.width, 340)
      // keep it inside the screen (open above when there is no room below)
      const left = Math.min(box.left, window.innerWidth - width - 8)
      const top = box.bottom + 380 > window.innerHeight ? Math.max(box.top - 380, 8) : box.bottom + 6
      setPos({ left: Math.max(left, 8), top, width })
    }
    setView({ year: chosen.getFullYear(), month: chosen.getMonth() })
    setOpen(true)
  }

  // close with Esc, a click outside, scrolling or resizing
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close()
      }
    }
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (!popRef.current?.contains(target) && !triggerRef.current?.contains(target)) close()
    }
    window.addEventListener('keydown', onKey, true)
    document.addEventListener('mousedown', onDown)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [open])

  // go to the previous or next month
  function moveMonth(step: number) {
    const next = new Date(view.year, view.month + step, 1)
    setView({ year: next.getFullYear(), month: next.getMonth() })
  }

  // the cells of the month: empty cells first, then the days
  const firstDay = new Date(view.year, view.month, 1).getDay()
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate()
  const cells: (number | null)[] = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  const monthName = new Date(view.year, view.month, 1).toLocaleDateString('en-PH', {
    month: 'long',
    year: 'numeric',
  })
  const shown = value
    ? chosen.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
    : 'Choose a date'

  return (
    <>
      <button type="button" ref={triggerRef} className="date-trigger" onClick={() => (open ? setOpen(false) : show())}>
        <span>{shown}</span>
        <Icon name="calendar" size={22} />
      </button>

      {/* drawn on the page itself, so no card can cover it */}
      {open &&
        createPortal(
          <div
            ref={popRef}
            className="date-pop"
            role="dialog"
            aria-label="Choose a date"
            style={{ left: pos.left, top: pos.top, width: pos.width }}
          >
            <div className="date-pop-head">
              <button type="button" className="date-nav" aria-label="Previous month" onClick={() => moveMonth(-1)}>
                <Icon name="arrow-left" size={22} />
              </button>
              <strong>{monthName}</strong>
              <button type="button" className="date-nav" aria-label="Next month" onClick={() => moveMonth(1)}>
                <Icon name="arrow-right" size={22} />
              </button>
            </div>

            <div className="date-grid">
              {WEEKDAYS.map((d) => (
                <div key={d} className="date-weekday">
                  {d}
                </div>
              ))}
              {cells.map((day, i) =>
                day === null ? (
                  <div key={'empty' + i} />
                ) : (
                  <button
                    type="button"
                    key={day}
                    className={
                      'date-day' +
                      (toText(view.year, view.month, day) === value ? ' selected' : '') +
                      (toText(view.year, view.month, day) === today() ? ' today' : '')
                    }
                    onClick={() => {
                      onChange(toText(view.year, view.month, day))
                      setOpen(false)
                    }}
                  >
                    {day}
                  </button>
                )
              )}
            </div>

            <div className="date-pop-foot">
              <button
                type="button"
                className="date-today"
                onClick={() => {
                  onChange(today())
                  setOpen(false)
                }}
              >
                Today
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
