import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useScrollLock } from '../../lib/useScrollLock'

type Props = {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void // Esc calls this too
}

// a pop-up drawn on the page itself (not inside a card), so no card can cover it
export default function Modal({ open, title, children, onClose }: Props) {
  useScrollLock(open)

  // Esc = close
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="modal-bg" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal">
        <h2>{title}</h2>
        {children}
      </div>
    </div>,
    document.body
  )
}
