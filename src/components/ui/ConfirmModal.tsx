import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import Button from './Button'
import CodeInput from './CodeInput'
import Modal from './Modal'

type Props = {
  open: boolean
  title: string
  children: ReactNode // the question
  confirmLabel?: string
  requireCode?: boolean // also ask to type a code shown on screen (for hide, delete, close...)
  ready?: boolean // false = something must be filled in first (the code and Yes are locked)
  notReady?: string // says what is missing
  onConfirm: () => void
  onCancel: () => void
}

// a pop-up that asks "are you sure?" (Esc or the Cancel button closes it)
export default function ConfirmModal({ open, title, onCancel, ...rest }: Props) {
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      {/* made again each time it opens, so the code is new every time */}
      <Question {...rest} onCancel={onCancel} />
    </Modal>
  )
}

// 4 letters and numbers (no 0, O, 1, I, so they are easy to read)
function makeCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join('')
}

function Question({
  children,
  confirmLabel = 'Yes',
  requireCode = false,
  ready = true,
  notReady,
  onConfirm,
  onCancel,
}: Omit<Props, 'open' | 'title'>) {
  const [code] = useState(makeCode)
  const empty = () => code.split('').map(() => '')
  const [typed, setTyped] = useState(empty)
  const [wrong, setWrong] = useState(false)

  // the Yes button or the Enter key (without a code)
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!requireCode && ready) onConfirm()
  }

  // the right code confirms by itself, a wrong one starts over
  function check(next: string[]) {
    const full = next.every((letter) => letter !== '')
    if (full && next.join('') === code) {
      setTyped(next)
      onConfirm()
      return
    }
    setWrong(full)
    setTyped(full ? empty() : next)
    // back to the first box
    if (full) document.querySelector<HTMLInputElement>('.code-input input')?.focus()
  }

  return (
    <form onSubmit={submit}>
      <div>{children}</div>

      {requireCode && (
        <div className="code-check">
          <p>Type this code to confirm:</p>
          <div className="code-show">{code}</div>
          <CodeInput value={typed} onChange={check} label="Confirmation code" disabled={!ready} />
          {!ready && notReady && <p className="hint">{notReady}</p>}
          {wrong && <p className="warning">That code is not right. Try again.</p>}
        </div>
      )}

      <div className="modal-actions">
        <Button type="button" variant="danger" onClick={onCancel}>
          Cancel
        </Button>
        {/* with a code there is no button, typing it is the confirmation */}
        {!requireCode && (
          <Button type="submit" disabled={!ready}>
            {confirmLabel}
          </Button>
        )}
      </div>
    </form>
  )
}
