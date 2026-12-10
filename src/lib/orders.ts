import type { OrderFull } from '../types'

// the amount that is billed on one line: packed weight if packed, else ordered amount.
// A per-piece line has no price until it is weighed (its packed weight is in kg).
export function billedQty(i: { ordered_qty: number; packed_qty: number | null; by_piece?: boolean }) {
  if (i.by_piece) return Number(i.packed_qty ?? 0)
  return Number(i.packed_qty ?? i.ordered_qty)
}

// a per-piece line that is not weighed yet
export const isPending = (i: { packed_qty: number | null; by_piece?: boolean }) => !!i.by_piece && i.packed_qty === null

// bill of one order
export function orderTotal(order: OrderFull) {
  return order.order_items.reduce((sum, i) => sum + billedQty(i) * i.unit_price, 0)
}

// the key of a per-piece amount in the New Order amounts (a normal amount uses the price id)
export const pieceKey = (variantId: string) => 'p:' + variantId

// how a line was packed compared with what was ordered
// same = exact, more = packed more than ordered, less = packed less, none = nothing packed
export type PackStatus = 'same' | 'more' | 'less' | 'none'

export function packStatus(ordered: number, packed: number | null, byPiece = false): PackStatus {
  if (packed === null || Number(packed) === 0) return 'none'
  if (byPiece) return 'same' // pieces and kg can not be compared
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
