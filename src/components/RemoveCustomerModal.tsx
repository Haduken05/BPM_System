import { useState } from 'react'
import ConfirmModal from './ui/ConfirmModal'
import ReasonSelect from './ui/ReasonSelect'

// common reasons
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
  const [reason, setReason] = useState('')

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
      <ReasonSelect reasons={REASONS} onChange={setReason} />
    </ConfirmModal>
  )
}
