import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

type Props = {
  content: ReactNode // what the tip says
  children: ReactNode // the thing you hover (an icon, a label...)
  // for a button inside: a tap does the button's job, on a phone press and hold shows the tip
  onButton?: boolean
}

// a tip that shows when you hover (or tab to) the thing inside.
// A click keeps it open until you click somewhere else (or click it again).
// It is drawn on the page itself, so no card can cover it.
export default function Tooltip({ content, children, onButton = false }: Props) {
  const id = useId()
  // where the tip is (null = hidden)
  const [pos, setPos] = useState<{ x: number; y: number; above: boolean } | null>(null)
  const [pinned, setPinned] = useState(false) // opened by a click
  const timer = useRef<number | undefined>(undefined) // press and hold, and hiding after it
  const held = useRef(false) // the finger stayed long enough to open the tip
  useEffect(() => () => clearTimeout(timer.current), [])

  function show(target: HTMLElement) {
    const r = target.getBoundingClientRect()
    const x = Math.min(Math.max(r.left + r.width / 2, 160), window.innerWidth - 160) // keep it on the screen
    const above = r.bottom + 170 > window.innerHeight // no room below: show above
    setPos({ x, y: above ? r.top - 8 : r.bottom + 8, above })
  }

  return (
    <span
      className={'tooltip-trigger' + (onButton ? ' on-button' : '')}
      tabIndex={onButton ? undefined : 0} // a button inside can already be tabbed to
      aria-describedby={pos ? id : undefined}
      onMouseEnter={(e) => show(e.currentTarget)}
      onMouseLeave={() => !pinned && setPos(null)}
      onPointerDown={(e) => {
        if (!onButton || e.pointerType !== 'touch') return
        const target = e.currentTarget
        held.current = false
        clearTimeout(timer.current)
        timer.current = window.setTimeout(() => {
          held.current = true
          show(target)
        }, 450)
      }}
      onPointerUp={() => {
        if (!onButton) return
        clearTimeout(timer.current)
        // leave the tip a moment after the finger lifts
        if (held.current) timer.current = window.setTimeout(() => setPos(null), 1500)
      }}
      onPointerCancel={() => clearTimeout(timer.current)}
      onContextMenu={(e) => onButton && e.preventDefault()}
      onClickCapture={(e) => {
        // that was press and hold, so do not press the button
        if (held.current) {
          e.stopPropagation()
          held.current = false
        }
      }}
      onClick={() => {
        if (onButton) {
          setPos(null)
          return
        }
        setPinned(!pinned)
        if (pinned) setPos(null)
      }}
      onFocus={(e) => show(e.currentTarget)}
      onBlur={() => {
        setPinned(false)
        setPos(null)
      }}
    >
      {children}
      {pos &&
        createPortal(
          <div
            id={id}
            role="tooltip"
            className="tooltip"
            style={{ left: pos.x, top: pos.y, transform: pos.above ? 'translate(-50%, -100%)' : 'translateX(-50%)' }}
          >
            {content}
          </div>,
          document.body
        )}
    </span>
  )
}
