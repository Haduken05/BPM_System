import { useEffect, useRef } from 'react'

const FAR_ENOUGH = 60 // pixels sideways before it counts

// is the finger on something that uses sideways movement itself?
function usesSideways(target: EventTarget | null) {
  let el = target instanceof Element ? target : null
  // typing boxes and pop-ups
  if (el?.closest('input, textarea, select, .modal-bg, .date-pop')) return true
  // something that scrolls sideways (a wide table, the veggie pages)
  while (el && el !== document.body) {
    const scrolls = ['auto', 'scroll'].includes(getComputedStyle(el).overflowX)
    if (scrolls && el.scrollWidth > el.clientWidth + 1) return true
    el = el.parentElement
  }
  return false
}

// calls onRight / onLeft when a finger swipes sideways on the screen
export function useSwipe(onRight: () => void, onLeft: () => void) {
  // keep the newest functions without adding the listeners again
  const actions = useRef({ onRight, onLeft })
  useEffect(() => {
    actions.current = { onRight, onLeft }
  })

  useEffect(() => {
    let start: { x: number; y: number; time: number } | null = null

    const down = (e: TouchEvent) => {
      const finger = e.touches[0]
      start =
        e.touches.length === 1 && !usesSideways(e.target)
          ? { x: finger.clientX, y: finger.clientY, time: Date.now() }
          : null
    }

    const move = (e: TouchEvent) => {
      if (!start) return
      const dx = e.touches[0].clientX - start.x
      const dy = e.touches[0].clientY - start.y
      // mostly up or down = scrolling, slow = not a swipe
      if (Math.abs(dy) > FAR_ENOUGH || Date.now() - start.time > 700) {
        start = null
        return
      }
      if (Math.abs(dx) < FAR_ENOUGH || Math.abs(dy) > Math.abs(dx) * 0.6) return
      start = null // once per swipe
      if (dx > 0) actions.current.onRight()
      else actions.current.onLeft()
    }

    window.addEventListener('touchstart', down, { passive: true })
    window.addEventListener('touchmove', move, { passive: true })
    return () => {
      window.removeEventListener('touchstart', down)
      window.removeEventListener('touchmove', move)
    }
  }, [])
}
