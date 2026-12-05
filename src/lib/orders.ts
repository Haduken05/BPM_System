import type { OrderFull } from '../types'

// bill of one order: packed weight if packed, else ordered weight
export function orderTotal(order: OrderFull) {
  return order.order_items.reduce(
    (sum, i) => sum + (i.packed_qty ?? i.ordered_qty) * i.unit_price,
    0
  )
}
