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
