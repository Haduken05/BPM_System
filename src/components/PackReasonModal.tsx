import { useState } from 'react'
import type { OrderFull } from '../types'
import { packStatus } from '../lib/orders'
import { unitLabel } from '../lib/format'
import { useIsPhone } from '../lib/useIsPhone'
import Badge from './ui/Badge'
import CompactCard from './ui/CompactCard'
import ConfirmModal from './ui/ConfirmModal'
import ReasonSelect from './ui/ReasonSelect'

const REASONS = [
  'Small difference in weighing',
  'Not enough supply',
  'Some were spoiled or damaged',
  'Added extra for the suki',
  'Customer asked to change',
]

export type PackLine = { id: string; name: string; ordered: number; packed: number; unit: string }

// the lines that were not packed exactly as ordered
export function offLines(items: OrderFull['order_items'], packedOf: (id: string) => number): PackLine[] {
  return items
    .filter((i) => packStatus(i.ordered_qty, packedOf(i.id), i.by_piece) !== 'same')
    .map((i) => ({
      id: i.id,
      name: i.variants.vegetables.name,
      ordered: i.ordered_qty,
      packed: packedOf(i.id),
      unit: i.variants.unit,
    }))
}

type Props = {
  code: string
  lines: PackLine[]
  onConfirm: (reason: string) => void
  onCancel: () => void
}

// asks why the weights are different before the order becomes Packed
export default function PackReasonModal({ code, lines, onConfirm, onCancel }: Props) {
  const phone = useIsPhone()
  const [reason, setReason] = useState('')

  return (
    <ConfirmModal
      open
      title="Weights are not exact"
      confirmLabel={phone ? 'Move to Packed' : 'Yes, move to Packed'}
      ready={!!reason}
      onCancel={onCancel}
      onConfirm={() => onConfirm(reason)}
    >
      <p>
        <strong>{code}</strong> was not packed exactly as ordered:
      </p>
      {phone ? (
        // phone: a small card per veggie
        <div className="compact-list pack-cards">
          {lines.map((l) => (
            <CompactCard
              key={l.id}
              title={l.name}
              aside={<Badge kind={l.packed > l.ordered ? 'prioritize' : 'expired'}>{l.packed > l.ordered ? 'More' : 'Less'}</Badge>}
            >
              <span>
                Ordered <strong>{l.ordered}</strong>
              </span>
              <span>
                Packed <strong>{l.packed}</strong>
              </span>
              <span>x {unitLabel(l.unit)}</span>
            </CompactCard>
          ))}
        </div>
      ) : (
        <ul className="pack-diffs">
          {lines.map((l) => (
            <li key={l.id}>
              <strong>{l.name}</strong>: packed {l.packed}, ordered {l.ordered} (x {unitLabel(l.unit)}),{' '}
              <span className={l.packed > l.ordered ? 'check-more' : 'check-none'}>
                {l.packed > l.ordered ? 'MORE' : 'LESS'}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="hint">The bill uses the packed weight.</p>
      <ReasonSelect reasons={REASONS} onChange={setReason} />
    </ConfirmModal>
  )
}
