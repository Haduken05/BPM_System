import { useEffect, useRef, useState } from 'react'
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
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import Stat from '../components/ui/Stat'
import PageSkeleton from '../components/ui/Skeleton'
import ToggleButton from '../components/ui/ToggleButton'
import SearchInput from '../components/ui/SearchInput'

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

  // packing mode: one order at a time, the other orders are hidden
  const [packingId, setPackingId] = useState<string | null>(null)
  const focus = orders.find((o) => o.id === packingId) ?? null
  const barRef = useRef<HTMLDivElement>(null)
  const scrollBefore = useRef(0)
  const wasPacking = useRef(false)

  function openPacking(id: string) {
    scrollBefore.current = window.scrollY // remember the place in the list
    setPackingId(id)
  }

  // scroll to the packing bar when it opens, and back to the old place when it closes
  useEffect(() => {
    if (packingId) barRef.current?.scrollIntoView({ block: 'start' })
    else if (wasPacking.current) window.scrollTo(0, scrollBefore.current)
    wasPacking.current = !!packingId
  }, [packingId])

  // Esc closes packing mode
  useEffect(() => {
    if (!packingId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPackingId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [packingId])

  // change the progress of an order
  async function changeStatus(id: string, status: string, reason?: string) {
    if (!supabase) return
    setError('')
    // becoming Packed also saves why the weights differ (null when they are exact)
    const change = status === 'packed' ? { status, pack_reason: reason ?? null } : { status }
    const { error } = await supabase.from('orders').update(change).eq('id', id)
    if (error) {
      setError(error.message)
      return
    }
    // show the new progress right away, then reload in the background
    queryClient.setQueryData<OrderFull[]>(['orders', cycleId], (old) =>
      (old ?? []).map((o) => (o.id === id ? { ...o, ...change } : o))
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

  if (cycleQuery.isLoading || ordersQuery.isLoading) return <PageSkeleton kind="orders" title />

  const loadError = cycleQuery.error ?? ordersQuery.error
  if (loadError) return <p>{loadError.message}</p>

  if (!cycleId) return <NoCycle title="Orders" />

  return (
    <div>
      <div className="page-head">
        <h1>Orders</h1>
        <p className="hint">Every order of this cycle, and where it is now.</p>
      </div>
      {error && <p>{error}</p>}

      {/* left: this cycle. right: the 3 numbers, then needed the most */}
      <div className="orders-top">
        <div>
          {cycleQuery.data && (
            <CycleProgress cycle={cycleQuery.data} orders={orders} harvestLines={harvestLines} />
          )}
        </div>
        <div>
          <div className="stats">
            <Stat label="Orders" value={orders.length} />
            <Stat label="Week total" value={money(weekTotal)} />
            <Stat
              label="Delivered"
              value={orders.filter((o) => o.status === 'delivered').length + ' of ' + orders.length}
            />
          </div>
          <DemandSummary orders={orders} />
        </div>
      </div>

      {/* packing mode: only this order is shown */}
      {focus && (
        <div ref={barRef}>
          <Card className="packing-bar">
            <div>
              <strong>
                Packing {focus.code} - {focus.suki?.full_name}
              </strong>
              <div className="hint">The other orders are hidden. Save or cancel to see them again (Esc also cancels).</div>
            </div>
            <Button variant="outline" onClick={() => setPackingId(null)}>
              Back to all orders
            </Button>
          </Card>
        </div>
      )}

      {/* sort and filter (paused while packing) */}
      <Card className="toolbar">
        <SearchInput
          placeholder="Search code or customer"
          value={search}
          disabled={!!focus}
          onChange={setSearch}
        />
        <select value={sort} disabled={!!focus} onChange={(e) => setSort(e.target.value)}>
          <option value="big">Big to small</option>
          <option value="small">Small to big</option>
          <option value="new">Newest first</option>
        </select>
        <select value={statusFilter} disabled={!!focus} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All progress</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <ToggleButton label="Pahabol Only" pressed={pahabolOnly} onChange={setPahabolOnly} disabled={!!focus} />
      </Card>

      {/* order list */}
      <div className="order-grid">
        {(focus ? [focus] : shown).map((o) => (
          <OrderCard
            key={o.id}
            order={o}
            packing={o.id === packingId}
            onPacking={(open) => (open ? openPacking(o.id) : setPackingId(null))}
            onStatus={changeStatus}
            onChanged={() => queryClient.invalidateQueries()}
          />
        ))}
      </div>
      {!focus && shown.length === 0 && (
        <EmptyState icon="search-x" title="No Orders Found">
          {orders.length === 0
            ? 'There are no orders in this cycle yet.'
            : 'Try a different search or change the filters.'}
        </EmptyState>
      )}
    </div>
  )
}
