import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useCycle, useIntake, useOrders } from '../lib/queries'
import { STATUS_LABELS } from '../lib/status'
import { money } from '../lib/format'
import { orderTotal } from '../lib/orders'
import type { OrderFull } from '../types'
import DemandSummary from '../components/DemandSummary'
import OrderCard from '../components/OrderCard'
import CycleProgress from '../components/CycleProgress'
import NoCycle from '../components/NoCycle'

export default function Orders() {
  const queryClient = useQueryClient()
  const cycleQuery = useCycle()
  const cycleId = cycleQuery.data?.id
  const ordersQuery = useOrders(cycleId)
  const orders = ordersQuery.data ?? []
  const harvestLines = useIntake(cycleId).data?.length ?? 0

  const [error, setError] = useState('')

  // sort and filter
  const [sort, setSort] = useState('big')
  const [statusFilter, setStatusFilter] = useState('all')
  const [pahabolOnly, setPahabolOnly] = useState(false)
  const [search, setSearch] = useState('')

  // change the progress of an order
  async function changeStatus(id: string, status: string) {
    if (!supabase) return
    setError('')
    const { error } = await supabase.from('orders').update({ status }).eq('id', id)
    if (error) {
      setError(error.message)
      return
    }
    // show the new progress right away, then reload in the background
    queryClient.setQueryData<OrderFull[]>(['orders', cycleId], (old) =>
      (old ?? []).map((o) => (o.id === id ? { ...o, status } : o))
    )
    queryClient.invalidateQueries()
  }

  // filter
  const text = search.trim().toLowerCase()
  const shown = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false
    if (pahabolOnly && !o.is_pahabol) return false
    if (text && !o.code.toLowerCase().includes(text) && !o.suki?.full_name.toLowerCase().includes(text))
      return false
    return true
  })

  // sort
  shown.sort((a, b) => {
    if (sort === 'big') return orderTotal(b) - orderTotal(a)
    if (sort === 'small') return orderTotal(a) - orderTotal(b)
    return b.created_at.localeCompare(a.created_at) // newest first
  })

  const weekTotal = orders.reduce((sum, o) => sum + orderTotal(o), 0)

  if (cycleQuery.isLoading || ordersQuery.isLoading) return <p>Loading...</p>

  const loadError = cycleQuery.error ?? ordersQuery.error
  if (loadError) return <p>{loadError.message}</p>

  if (!cycleId) return <NoCycle title="Orders" />

  return (
    <div>
      <h1>Orders</h1>
      {error && <p>{error}</p>}

      {cycleQuery.data && (
        <CycleProgress cycle={cycleQuery.data} orders={orders} harvestLines={harvestLines} />
      )}

      <DemandSummary orders={orders} />

      <div className="box">
        <strong>{orders.length} orders</strong> this week, total {money(weekTotal)}
      </div>

      {/* sort and filter */}
      <div className="box">
        <input
          placeholder="Search code or customer"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="big">Big to small</option>
          <option value="small">Small to big</option>
          <option value="new">Newest first</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All progress</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <label>
          <input
            type="checkbox"
            checked={pahabolOnly}
            onChange={(e) => setPahabolOnly(e.target.checked)}
          />
          Pahabol only
        </label>
      </div>

      {/* order list */}
      {shown.map((o) => (
        <OrderCard
          key={o.id}
          order={o}
          onStatus={changeStatus}
          onChanged={() => queryClient.invalidateQueries()}
        />
      ))}
      {shown.length === 0 && <p>No orders found.</p>}
    </div>
  )
}
