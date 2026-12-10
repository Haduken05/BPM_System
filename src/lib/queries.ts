import { useQuery } from '@tanstack/react-query'
import { supabase } from './supabase'
import type {
  AnalyticsIntake,
  AnalyticsOrder,
  Cycle,
  IntakeRow,
  OrderedRow,
  OrderFull,
  Suki,
  SupplyRow,
  SystemSettings,
  Variant,
  Vegetable,
  VegetableWithVariants,
} from '../types'

// get the supabase client (stop with a clear message if .env is missing)
export function getDb() {
  if (!supabase) throw new Error('Supabase keys are missing in .env')
  return supabase
}

// open weekly cycle (newest)
export function useCycle() {
  return useQuery({
    queryKey: ['cycle'],
    queryFn: async () => {
      const { data, error } = await getDb()
        .from('cycles')
        .select('id, week_start')
        .eq('status', 'open')
        .order('week_start', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      return data as { id: string; week_start: string } | null
    },
  })
}

// all customers (hidden ones too, pages filter them)
export function useCustomers() {
  return useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      const { data, error } = await getDb().from('suki').select('*').order('full_name')
      if (error) throw error
      return data as Suki[]
    },
  })
}

// all veggies (hidden ones too, for Vegetables Settings)
export function useAllVeggies() {
  return useQuery({
    queryKey: ['veggies'],
    queryFn: async () => {
      const { data, error } = await getDb().from('vegetables').select('*').order('name')
      if (error) throw error
      return data as Vegetable[]
    },
  })
}

// all prices of one veggie (hidden ones too)
export function useVariants(veggieId: string) {
  return useQuery({
    queryKey: ['variants', veggieId],
    queryFn: async () => {
      const { data, error } = await getDb()
        .from('variants')
        .select('*')
        .eq('vegetable_id', veggieId)
        .order('price')
      if (error) throw error
      return data as Variant[]
    },
  })
}

// active veggies with their active prices (for orders, harvest log, stock)
// withoutPrice = true also gives the veggies that have no price yet (New Order shows them as "no price yet")
export function useVeggiesWithPrices(withoutPrice = false) {
  return useQuery({
    queryKey: ['veggiesWithPrices', withoutPrice],
    queryFn: async () => {
      const { data, error } = await getDb()
        .from('vegetables')
        .select('id, name, variants(id, vegetable_id, size, quality, unit, price, active)')
        .eq('active', true)
        .order('name')
      if (error) throw error
      return (data as VegetableWithVariants[])
        .map((v) => ({ ...v, variants: v.variants.filter((x) => x.active) }))
        .filter((v) => withoutPrice || v.variants.length > 0)
    },
  })
}

// orders of one week with customer and lines
export function useOrders(cycleId: string | undefined) {
  return useQuery({
    queryKey: ['orders', cycleId],
    enabled: !!cycleId,
    queryFn: async () => {
      const { data, error } = await getDb()
        .from('orders')
        .select(
          `*,
           suki(full_name, messenger_name, address, contact, delivery_notes),
           order_items(id, ordered_qty, packed_qty, unit_price, by_piece,
             variants(unit, size, quality, vegetables(name)))`
        )
        .eq('cycle_id', cycleId!)
      if (error) throw error
      return data as unknown as OrderFull[]
    },
  })
}

// harvest lines of one week (Harvest Log page)
export function useIntake(cycleId: string | undefined) {
  return useQuery({
    queryKey: ['intake', cycleId],
    enabled: !!cycleId,
    queryFn: async () => {
      const { data, error } = await getDb()
        .from('supplier_intake')
        .select(
          'id, source, qty, cost, intake_date, variants(unit, size, quality, vegetables(name))'
        )
        .eq('cycle_id', cycleId!)
        .order('intake_date', { ascending: false })
      if (error) throw error
      return data as unknown as IntakeRow[]
    },
  })
}

// harvest lines of one week with shelf life (Stock page)
export function useSupply(cycleId: string | undefined) {
  return useQuery({
    queryKey: ['supply', cycleId],
    enabled: !!cycleId,
    queryFn: async () => {
      const { data, error } = await getDb()
        .from('supplier_intake')
        .select('id, source, qty, intake_date, variants(unit, vegetables(id, name, shelf_life_days))')
        .eq('cycle_id', cycleId!)
      if (error) throw error
      return data as unknown as SupplyRow[]
    },
  })
}

// ordered lines of one week (Stock page)
export function useOrderedLines(cycleId: string | undefined) {
  return useQuery({
    queryKey: ['orderedLines', cycleId],
    enabled: !!cycleId,
    queryFn: async () => {
      const { data, error } = await getDb()
        .from('order_items')
        .select('ordered_qty, variants(unit, vegetables(id, name)), orders!inner(cycle_id)')
        .eq('by_piece', false) // pieces have no known kg yet
        .eq('orders.cycle_id', cycleId!)
      if (error) throw error
      return data as unknown as OrderedRow[]
    },
  })
}

// everything for Analytics: the 3 requests run at the same time
export function useAnalytics() {
  return useQuery({
    queryKey: ['analytics'],
    queryFn: async () => {
      const db = getDb()
      const [cycles, orders, intake] = await Promise.all([
        db.from('cycles').select('*').order('week_start', { ascending: false }),
        db
          .from('orders')
          .select(
            `id, cycle_id, suki(full_name),
             order_items(ordered_qty, packed_qty, unit_price, by_piece, variants(unit, vegetables(name)))`
          ),
        db.from('supplier_intake').select('cycle_id, qty, cost, variants(unit, vegetables(name))'),
      ])
      const failed = cycles.error ?? orders.error ?? intake.error
      if (failed) throw failed
      return {
        cycles: cycles.data as Cycle[],
        orders: orders.data as unknown as AnalyticsOrder[],
        intake: intake.data as unknown as AnalyticsIntake[],
      }
    },
  })
}

// used until the settings are loaded (or if the table is not made yet)
export const DEFAULT_SETTINGS: SystemSettings = {
  auto_start_enabled: true,
  auto_start_time: '23:59',
  warning_time: '18:00',
  timezone: 'Asia/Manila',
}

// system settings (key and value rows become one object)
export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const { data, error } = await getDb().from('system_settings').select('key, value')
      if (error) throw error
      const settings: Record<string, unknown> = { ...DEFAULT_SETTINGS }
      data.forEach((row) => {
        if (row.key in settings) settings[row.key] = row.value
      })
      return settings as SystemSettings
    },
  })
}
