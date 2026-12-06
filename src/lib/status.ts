// plain words for each order status
export const STATUS_LABELS: Record<string, string> = {
  confirmed: 'Order Confirmed',
  sourcing: 'Sourcing & Harvest Picked Up',
  packed: 'Weighed & Packed',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
}

// the 5 steps the suki sees on the public tracker (in order)
export const PUBLIC_STEPS = [
  { value: 'confirmed', label: 'Order Confirmed' },
  { value: 'sourcing', label: 'Sourcing from Farms' },
  { value: 'packed', label: 'Weighed & Packed' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
]

// the steps of an order, in order
export const STEP_ORDER = ['confirmed', 'sourcing', 'packed', 'out_for_delivery', 'delivered']

// short names for the progress card (the long names above are used in labels and the tracker)
export const STEP_NAMES: Record<string, string> = {
  confirmed: 'Order Confirmed',
  sourcing: 'Sourcing',
  packed: 'Packed',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
}

// the step before and the step after (null when there is none)
export function stepAround(status: string) {
  const at = STEP_ORDER.indexOf(status)
  return {
    prev: at > 0 ? STEP_ORDER[at - 1] : null,
    next: at !== -1 && at < STEP_ORDER.length - 1 ? STEP_ORDER[at + 1] : null,
  }
}
