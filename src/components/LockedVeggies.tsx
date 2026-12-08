import type { ReactNode } from 'react'
import { titleCase, unitName } from '../lib/format'
import type { VegetableWithVariants } from '../types'
import Card from './ui/Card'
import CompactCard from './ui/CompactCard'
import { useIsPhone } from '../lib/useIsPhone'
import Icon from './ui/Icon'

type Props = {
  veggies: VegetableWithVariants[]
  quantities: Record<string, number>
  locked: string[]
  footer?: ReactNode // for example a button, shown at the bottom right of the card
}

// a small card: the veggies that are locked, with their sizes, qualities and amounts
export default function LockedVeggies({ veggies, quantities, locked, footer }: Props) {
  const phone = useIsPhone()
  const rows = veggies.filter((v) => locked.includes(v.id))
  // one line per size and quality that has an amount
  const lines = rows.flatMap((v) =>
    v.variants.filter((x) => (quantities[x.id] ?? 0) > 0).map((x) => ({ ...x, name: v.name, qty: quantities[x.id] }))
  )

  return (
    <Card className="locked-card">
      <h3>
        <Icon name="lock" size={18} /> Locked Veggies ({rows.length})
      </h3>
      {rows.length === 0 && <p className="hint">No locked veggies yet. Lock a veggie to continue.</p>}
      {phone ? (
        // phone: small cards
        <div className="compact-list">
          {lines.map((l) => (
            <CompactCard
              key={l.id}
              className="locked-compact"
              title={l.name}
              aside={
                <strong>
                  {l.qty}
                  {unitName(l.unit)}
                </strong>
              }
            >
              <span>
                {titleCase(l.quality)} | {titleCase(l.size)}
              </span>
            </CompactCard>
          ))}
        </div>
      ) : (
        // 4 columns: Name  Variant | Size - kilo
        <div className="locked-grid">
          {lines.map((l) => (
            <div key={l.id} className="locked-line">
              <span>{l.name}</span>
              <span>{titleCase(l.quality)}</span>
              <span>| {titleCase(l.size)}</span>
              <strong>
                - {l.qty}
                {unitName(l.unit)}
              </strong>
            </div>
          ))}
        </div>
      )}
      {footer && <div className="locked-footer">{footer}</div>}
    </Card>
  )
}
