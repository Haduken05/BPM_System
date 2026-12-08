import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

type Props = {
  open: boolean
  onClose: () => void
  label: string // read by screen readers
  children: ReactNode
}

// a panel that slides in from the left, over a dark background.
// While it is open the page behind can not scroll.
export default function Drawer({ open, onClose, label, children }: Props) {
  // keep the newest onClose without running the effect again
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    root.classList.add('no-scroll')

    // close with the Esc key or the phone's back button
    const close = () => closeRef.current()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('popstate', close)

    return () => {
      root.classList.remove('no-scroll')
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('popstate', close)
    }
  }, [open])

  return (
    // inert = a closed drawer can not be clicked or tabbed into
    <div className={'drawer' + (open ? ' open' : '')} inert={!open}>
      <div className="drawer-bg" onClick={onClose} />
      <div className="drawer-panel" role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </div>
    </div>
  )
}
