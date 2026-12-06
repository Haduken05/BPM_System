import type { OrderFull } from '../types'

// bill of one order: packed weight if packed, else ordered weight
export function orderTotal(order: OrderFull) {
  return order.order_items.reduce(
    (sum, i) => sum + (i.packed_qty ?? i.ordered_qty) * i.unit_price,
    0
  )
}

// how a line was packed compared with what was ordered
// same = exact, more = packed more than ordered, less = packed less, none = nothing packed
export type PackStatus = 'same' | 'more' | 'less' | 'none'

export function packStatus(ordered: number, packed: number | null): PackStatus {
  if (packed === null || Number(packed) === 0) return 'none'
  const diff = Number(packed) - Number(ordered)
  if (Math.abs(diff) < 0.0001) return 'same'
  return diff > 0 ? 'more' : 'less'
}

// words for the hover tip of the check icon
export const PACK_STATUS_TEXT: Record<PackStatus, string> = {
  same: 'Packed the SAME as ordered',
  more: 'Packed MORE than ordered',
  less: 'Packed LESS than ordered',
  none: 'NOTHING packed yet',
}
