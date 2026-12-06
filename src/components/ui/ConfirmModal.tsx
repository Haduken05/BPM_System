import type { ReactNode } from 'react'
import Button from './Button'
import Modal from './Modal'

type Props = {
  open: boolean
  title: string
  children: ReactNode // the question
  confirmLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

// a pop-up that asks "are you sure?" (Esc or the Cancel button closes it)
export default function ConfirmModal({ open, title, children, confirmLabel = 'Yes', onConfirm, onCancel }: Props) {
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <div>{children}</div>
      <div className="modal-actions">
        <Button variant="danger" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}
