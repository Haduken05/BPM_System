import type { VegetableWithVariants } from '../types'
import { money, variantLabel } from '../lib/format'

type Props = {
  veggies: VegetableWithVariants[]
  quantities: Record<string, number>
  onChange: (variantId: string, qty: number) => void
}

// quick amounts
const PRESETS = [0.5, 1, 2]

// step 3: choose how much of each veggie
export default function ProduceEncoder({ veggies, quantities, onChange }: Props) {
  return (
    <div className="box">
      <h2>Step 3: Produce</h2>

      {veggies.map((v) => (
        <div key={v.id} className="box">
          <h3>{v.name}</h3>
          {v.variants.map((variant) => {
            const qty = quantities[variant.id] ?? 0
            return (
              <div key={variant.id}>
                <div>
                  {variantLabel(variant.size, variant.quality)} - {money(variant.price)} per{' '}
                  {variant.unit}
                </div>
                <button onClick={() => onChange(variant.id, Math.max(0, qty - 0.5))}>-</button>
                <strong> {qty} </strong>
                <button onClick={() => onChange(variant.id, qty + 0.5)}>+</button>
                {PRESETS.map((p) => (
                  <button key={p} onClick={() => onChange(variant.id, p)}>
                    {p}
                  </button>
                ))}
                <button onClick={() => onChange(variant.id, 0)}>Clear</button>
              </div>
            )
          })}
        </div>
      ))}
      {veggies.length === 0 && <p>No veggies with prices yet. Add them in Settings.</p>}
    </div>
  )
}
