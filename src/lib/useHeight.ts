import { useCallback, useRef, useState, useSyncExternalStore } from 'react'

// the height of an element, kept up to date (0 heights are ignored, for example while it is hidden)
// accept = optional check on the element, only then the height is taken
export function useHeight(accept?: (el: HTMLElement) => boolean) {
  const [height, setHeight] = useState(0)
  const observer = useRef<ResizeObserver | null>(null)

  const ref = useCallback(
    (el: HTMLElement | null) => {
      observer.current?.disconnect()
      if (!el) return
      const update = () => {
        if (el.offsetHeight > 0 && (!accept || accept(el))) setHeight(el.offsetHeight)
      }
      observer.current = new ResizeObserver(update)
      observer.current.observe(el)
      update()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  return [ref, height] as const
}

// true on a wide screen (the two columns are side by side)
export function useWide() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia('(min-width: 801px)')
      query.addEventListener('change', onChange)
      return () => query.removeEventListener('change', onChange)
    },
    () => window.matchMedia('(min-width: 801px)').matches
  )
}
