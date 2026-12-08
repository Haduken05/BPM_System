import { useEffect } from 'react'

// how many things are holding the page still right now
let locks = 0

// while "locked" is true the page behind can not scroll (pop-ups and the phone menu)
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return
    const root = document.documentElement
    if (locks === 0) {
      // keep the space of the scrollbar, so the page does not jump sideways
      const bar = window.innerWidth - root.clientWidth
      if (bar > 0) document.body.style.paddingRight = bar + 'px'
      root.classList.add('no-scroll')
    }
    locks += 1

    return () => {
      locks -= 1
      // only the last one frees the page
      if (locks === 0) {
        root.classList.remove('no-scroll')
        document.body.style.paddingRight = ''
      }
    }
  }, [locked])
}
