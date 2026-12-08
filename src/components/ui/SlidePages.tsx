import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

type Props = {
  pages: ReactNode[] // each item is one page
  className?: string // for the sliding box (for example to give it a height)
  dotLabel?: (page: number) => string // text for the circle of a page (screen readers)
  start?: number // the page to open on
  onPage?: (page: number) => void // told when the page changes
}

// pages that slide left and right, with circles at the bottom
// (the mouse wheel moves one page, a sideways swipe works too, a circle jumps to its page)
export default function SlidePages({ pages, className = '', dotLabel, start = 0, onPage }: Props) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(start)
  const count = pages.length

  // open on the asked page (only the first time)
  const first = useRef(start)
  useLayoutEffect(() => {
    const box = trackRef.current
    if (box) box.scrollLeft = first.current * box.clientWidth
  }, [])

  // the mouse wheel moves one page (only while there is a next or a previous page)
  useEffect(() => {
    const box = trackRef.current
    if (!box || count < 2) return
    let waiting = false
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return // a sideways swipe works by itself
      const at = Math.round(box.scrollLeft / box.clientWidth)
      const to = at + (e.deltaY > 0 ? 1 : -1)
      if (to < 0 || to >= count) return // no more pages: the page scrolls
      e.preventDefault()
      if (waiting) return
      waiting = true
      box.scrollTo({ left: to * box.clientWidth, behavior: 'smooth' })
      setTimeout(() => (waiting = false), 450)
    }
    box.addEventListener('wheel', onWheel, { passive: false })
    return () => box.removeEventListener('wheel', onWheel)
  }, [count])

  return (
    <div className="slide-box">
      <div
        ref={trackRef}
        className={('slide-track ' + className).trim()}
        onScroll={(e) => {
          const at = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth)
          setPage(at)
          onPage?.(at)
        }}
      >
        {pages.map((content, n) => (
          <div className="slide-page" key={n}>
            {content}
          </div>
        ))}
      </div>

      {/* circles: which page is showing (click one to go there) */}
      {count > 1 && (
        <div className="set-dots">
          {pages.map((_, n) => (
            <button
              key={n}
              type="button"
              className={'set-dot' + (n === page ? ' on' : '')}
              aria-label={dotLabel ? dotLabel(n) : 'Page ' + (n + 1)}
              onClick={() =>
                trackRef.current?.scrollTo({ left: n * trackRef.current.clientWidth, behavior: 'smooth' })
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}
