import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

type Props = {
  content: ReactNode // what the tip says
  children: ReactNode // the thing you hover (an icon, a label...)
}

// a tip that shows when you hover (or tab to) the thing inside.
// A click keeps it open until you click somewhere else (or click it again).
// It is drawn on the page itself, so no card can cover it.
export default function Tooltip({ content, children }: Props) {
  const id = useId()
  // where the tip is (null = hidden)
  const [pos, setPos] = useState<{ x: number; y: number; above: boolean } | null>(null)
  const [pinned, setPinned] = useState(false) // opened by a click

  function show(target: HTMLElement) {
    const r = target.getBoundingClientRect()
    const x = Math.min(Math.max(r.left + r.width / 2, 160), window.innerWidth - 160) // keep it on the screen
    const above = r.bottom + 170 > window.innerHeight // no room below: show above
    setPos({ x, y: above ? r.top - 8 : r.bottom + 8, above })
  }

  return (
    <span
      className="tooltip-trigger"
      tabIndex={0}
      aria-describedby={pos ? id : undefined}
      onMouseEnter={(e) => show(e.currentTarget)}
      onMouseLeave={() => !pinned && setPos(null)}
      onClick={() => {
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
