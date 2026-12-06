import type { ReactNode } from 'react'
import { titleCase, unitName } from '../lib/format'
import type { VegetableWithVariants } from '../types'
import Card from './ui/Card'
import Icon from './ui/Icon'

type Props = {
  veggies: VegetableWithVariants[]
  quantities: Record<string, number>
  locked: string[]
  footer?: ReactNode // for example a button, shown at the bottom right of the card
}

// a small card: the veggies that are locked, with their sizes, qualities and amounts
export default function LockedVeggies({ veggies, quantities, locked, footer }: Props) {
  const rows = veggies.filter((v) => locked.includes(v.id))

  return (
    <Card className="locked-card">
      <h3>
        <Icon name="lock" size={18} /> Locked Veggies ({rows.length})
      </h3>
      {rows.length === 0 && <p className="hint">No locked veggies yet. Lock a veggie to continue.</p>}
      {/* 4 columns: Name  Variant | Size - kilo */}
      <div className="locked-grid">
        {rows.flatMap((v) =>
          v.variants
            .filter((x) => (quantities[x.id] ?? 0) > 0)
            .map((x) => (
              <div key={x.id} className="locked-line">
                <span>{v.name}</span>
                <span>{titleCase(x.quality)}</span>
                <span>| {titleCase(x.size)}</span>
                <strong>
                  - {quantities[x.id]}
                  {unitName(x.unit)}
                </strong>
              </div>
            ))
        )}
      </div>
      {footer && <div className="locked-footer">{footer}</div>}
    </Card>
  )
}
