// shapes of our database rows

export type Vegetable = {
  id: string
  name: string
  shelf_life_days: number
  active: boolean
}

export type Variant = {
  id: string
  vegetable_id: string
  size: string | null
  quality: string | null
  unit: string
  price: number
  active: boolean
}

// a customer (table name is "suki")
export type Suki = {
  id: string
  full_name: string
  messenger_name: string | null
  address: string | null
  contact: string | null
  delivery_notes: string | null
  active: boolean
  removed_reason?: string | null // why they were removed
}

// a vegetable with its prices (used in the order encoder)
export type VegetableWithVariants = {
  id: string
  name: string
  variants: Variant[]
}

// one order with its customer and lines (used on the Orders page)
export type OrderFull = {
  id: string
  code: string
  status: string
  pack_reason?: string | null // why the packed weights differ from the order
  is_pahabol: boolean
  created_at: string
  suki: {
    full_name: string
    messenger_name: string | null
    address: string | null
    contact: string | null
    delivery_notes: string | null
  } | null
  order_items: {
    id: string
    ordered_qty: number
    packed_qty: number | null
    unit_price: number
    by_piece: boolean // true: ordered_qty = pieces, packed_qty = kg weighed, unit_price = per kg
    variants: {
      unit: string
      size: string | null
      quality: string | null
      vegetables: { name: string }
    }
  }[]
}

// one line of supplier intake (what a farmer delivered)
export type IntakeRow = {
  id: string
  source: string
  qty: number
  cost: number
  intake_date: string
  variants: {
    unit: string
    size: string | null
    quality: string | null
    vegetables: { name: string }
  }
}

// one harvest line with the veggie shelf life (used on the Stock page)
export type SupplyRow = {
  id: string
  source: string
  qty: number
  intake_date: string
  variants: {
    unit: string
    vegetables: { id: string; name: string; shelf_life_days: number }
  }
}

// one ordered line (used to count what is already sold)
export type OrderedRow = {
  ordered_qty: number
  variants: {
    unit: string
    vegetables: { id: string; name: string }
  }
}

// weekly cycle
export type Cycle = {
  id: string
  week_start: string
  status: string
  closed_at: string | null
}

// order with lines (used for sales numbers)
export type AnalyticsOrder = {
  id: string
  cycle_id: string
  suki: { full_name: string } | null
  order_items: {
    ordered_qty: number
    packed_qty: number | null
    unit_price: number
    by_piece: boolean
    variants: { unit: string; vegetables: { name: string } }
  }[]
}

// harvest line (used for cost numbers)
export type AnalyticsIntake = {
  cycle_id: string
  qty: number
  cost: number
  variants: { unit: string; vegetables: { name: string } }
}

// settings saved in the system_settings table
export type SystemSettings = {
  auto_start_enabled: boolean
  auto_start_time: string // "23:59"
  warning_time: string // "18:00"
  timezone: string
}
