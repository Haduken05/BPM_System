import { useState } from 'react'
import ConfirmModal from './ui/ConfirmModal'

// common reasons ("Other" opens a box to type it)
const REASONS = [
  'Stopped ordering',
  'Moved to another area',
  'Duplicate profile',
  'Unpaid balance',
  'Customer asked to be removed',
]

type Props = {
  name: string
  onConfirm: (reason: string) => void
  onCancel: () => void
}

// asks why, then the code, before a customer is removed
export default function RemoveCustomerModal({ name, onConfirm, onCancel }: Props) {
  const [choice, setChoice] = useState('')
  const [other, setOther] = useState('')
  const reason = choice === 'other' ? other.trim() : choice

  return (
    <ConfirmModal
      open
      title="Remove this customer?"
      requireCode
      ready={!!reason}
      notReady="Choose a reason first."
      onCancel={onCancel}
      onConfirm={() => onConfirm(reason)}
    >
      <p>
        Remove <strong>{name}</strong>? Their old orders are kept, and you can restore them later.
      </p>
      <div className="remove-reason">
        <label htmlFor="remove-reason">Reason</label>
        <select id="remove-reason" value={choice} onChange={(e) => setChoice(e.target.value)}>
          <option value="">Choose a reason</option>
          {REASONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
          <option value="other">Other</option>
        </select>
        {choice === 'other' && (
          <input
            placeholder="Type the reason"
            aria-label="Other reason"
            maxLength={200}
            value={other}
            onChange={(e) => setOther(e.target.value)}
          />
        )}
      </div>
    </ConfirmModal>
  )
}
