import type { VegetableWithVariants } from '../types'
import { pieceKey } from './orders'

// a veggie can be ordered by piece when it has a per-kg price (no fixed price: it is priced after weighing).
export const PIECE = 'piece'

// old price units that are not used anymore: a piece has no fixed price, and 1/2 kg and 1/4 kg are
// just quick amounts of the per-kg price, and a bundle (tali) is the same as a pack
const OLD_UNITS = ['1 piece', '0.5 kg', '0.25 kg', '1 bundle']
export const priced = (v: VegetableWithVariants) => v.variants.filter((x) => !OLD_UNITS.includes(x.unit))

// the ways to order a veggie: its price units, and "piece" right after kg
export function unitsOf(v: VegetableWithVariants) {
  const units = [...new Set(priced(v).map((x) => x.unit))]
  const at = units.indexOf('1 kg')
  if (at !== -1) units.splice(at + 1, 0, PIECE)
  return units
}

// every amount that is added to a veggie: its price, the key where the amount is kept, and how it is ordered
export function addedLines(v: VegetableWithVariants, quantities: Record<string, number>) {
  return priced(v).flatMap((x) => [
    { key: x.id, variant: x, mode: x.unit },
    ...(x.unit === '1 kg' ? [{ key: pieceKey(x.id), variant: x, mode: PIECE }] : []),
  ]).filter((l) => (quantities[l.key] ?? 0) > 0)
}
