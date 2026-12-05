import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useAnalytics } from '../lib/queries'
import { money } from '../lib/format'
import { formatCycle } from '../lib/cycleDates'
import type { AnalyticsIntake, AnalyticsOrder } from '../types'

// money of one order line: packed weight if packed, else ordered
function lineTotal(i: AnalyticsOrder['order_items'][number]) {
  return (i.packed_qty ?? i.ordered_qty) * i.unit_price
}

// numbers for one cycle
function getNumbers(orders: AnalyticsOrder[], intake: AnalyticsIntake[]) {
  const revenue = orders.reduce((sum, o) => sum + o.order_items.reduce((s, i) => s + lineTotal(i), 0), 0)
  const cost = intake.reduce((sum, r) => sum + Number(r.cost), 0)
  return { revenue, cost, profit: revenue - cost }
}

export default function AnalyticsView() {
  const queryClient = useQueryClient()

  // all weeks, orders and harvest (loaded at the same time)
  const analyticsQuery = useAnalytics()
  const cycles = analyticsQuery.data?.cycles ?? []
  const orders = analyticsQuery.data?.orders ?? []
  const intake = analyticsQuery.data?.intake ?? []

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [error, setError] = useState('')

  // close the selected week
  async function closeWeek(id: string) {
    if (!supabase) return
    if (!confirm('Close this week? New orders will need a new weekly cycle.')) return
    const { error } = await supabase
      .from('cycles')
      .update({ status: 'closed', closed_at: new Date().toISOString() })
      .eq('id', id)
    if (error) setError(error.message)
    else queryClient.invalidateQueries()
  }

  if (analyticsQuery.isLoading) return <p>Loading...</p>
  if (analyticsQuery.error) return <p>{analyticsQuery.error.message}</p>
  if (cycles.length === 0) return <p>No weekly cycles yet.</p>

  const cycle =
    cycles.find((c) => c.id === selectedId) ?? cycles.find((c) => c.status === 'open') ?? cycles[0]
  const weekOrders = orders.filter((o) => o.cycle_id === cycle.id)
  const weekIntake = intake.filter((r) => r.cycle_id === cycle.id)
  const { revenue, cost, profit } = getNumbers(weekOrders, weekIntake)

  // most gathered: harvest per veggie and unit
  const gathered: Record<string, { name: string; unit: string; qty: number; cost: number }> = {}
  weekIntake.forEach((r) => {
    const name = r.variants.vegetables.name
    const key = name + '|' + r.variants.unit
    if (!gathered[key]) gathered[key] = { name, unit: r.variants.unit, qty: 0, cost: 0 }
    gathered[key].qty += Number(r.qty)
    gathered[key].cost += Number(r.cost)
  })
  const gatheredList = Object.values(gathered).sort((a, b) => b.qty - a.qty)

  // most selling: sold per veggie and unit
  const selling: Record<string, { name: string; unit: string; qty: number; revenue: number }> = {}
  weekOrders.forEach((o) =>
    o.order_items.forEach((i) => {
      const name = i.variants.vegetables.name
      const key = name + '|' + i.variants.unit
      if (!selling[key]) selling[key] = { name, unit: i.variants.unit, qty: 0, revenue: 0 }
      selling[key].qty += i.packed_qty ?? i.ordered_qty
      selling[key].revenue += lineTotal(i)
    })
  )
  const sellingList = Object.values(selling).sort((a, b) => b.revenue - a.revenue)

  // bill per customer
  const bills: Record<string, { name: string; orders: number; total: number }> = {}
  weekOrders.forEach((o) => {
    const name = o.suki?.full_name ?? 'Unknown'
    if (!bills[name]) bills[name] = { name, orders: 0, total: 0 }
    bills[name].orders += 1
    bills[name].total += o.order_items.reduce((s, i) => s + lineTotal(i), 0)
  })
  const billList = Object.values(bills).sort((a, b) => b.total - a.total)

  return (
    <div>
      {error && <p>{error}</p>}

      {/* choose the week */}
      <div className="box">
        <label>Week: </label>
        <select value={cycle.id} onChange={(e) => setSelectedId(e.target.value)}>
          {cycles.map((c) => (
            <option key={c.id} value={c.id}>
              {formatCycle(c.week_start)} ({c.status})
            </option>
          ))}
        </select>
        {cycle.status === 'open' ? (
          <button onClick={() => closeWeek(cycle.id)}>Close This Week</button>
        ) : (
          <span> Closed on {cycle.closed_at?.slice(0, 10)}</span>
        )}
      </div>

      {/* money cards */}
      <div className="split">
        <div className="box">
          <div>Gross Revenue</div>
          <h2>{money(revenue)}</h2>
        </div>
        <div className="box">
          <div>Total Supplier Cost</div>
          <h2>{money(cost)}</h2>
        </div>
        <div className="box">
          <div>Net Profit</div>
          <h2>{money(profit)}</h2>
        </div>
      </div>
      <p>Revenue is the billed amount. It does not show who has paid yet.</p>

      <div className="split">
        <div className="box">
          <h2>Most Selling Produce</h2>
          <table>
            <thead>
              <tr>
                <th>Veggie</th>
                <th>Sold</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {sellingList.map((r) => (
                <tr key={r.name + r.unit}>
                  <td>{r.name}</td>
                  <td>
                    {r.qty} x {r.unit}
                  </td>
                  <td>{money(r.revenue)}</td>
                </tr>
              ))}
              {sellingList.length === 0 && (
                <tr>
                  <td colSpan={3}>No orders this week.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="box">
          <h2>Most Gathered Produce</h2>
          <table>
            <thead>
              <tr>
                <th>Veggie</th>
                <th>Gathered</th>
                <th>Cost</th>
              </tr>
            </thead>
            <tbody>
              {gatheredList.map((r) => (
                <tr key={r.name + r.unit}>
                  <td>{r.name}</td>
                  <td>
                    {r.qty} x {r.unit}
                  </td>
                  <td>{money(r.cost)}</td>
                </tr>
              ))}
              {gatheredList.length === 0 && (
                <tr>
                  <td colSpan={3}>No harvest logged this week.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* bill per customer */}
      <div className="box">
        <h2>Consolidated Bills</h2>
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Orders</th>
              <th>Total Bill</th>
            </tr>
          </thead>
          <tbody>
            {billList.map((b) => (
              <tr key={b.name}>
                <td>{b.name}</td>
                <td>{b.orders}</td>
                <td>{money(b.total)}</td>
              </tr>
            ))}
            {billList.length === 0 && (
              <tr>
                <td colSpan={3}>No orders this week.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* all weeks */}
      <div className="box">
        <h2>Weekly Archive</h2>
        <table>
          <thead>
            <tr>
              <th>Week</th>
              <th>Status</th>
              <th>Orders</th>
              <th>Revenue</th>
              <th>Cost</th>
              <th>Profit</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {cycles.map((c) => {
              const os = orders.filter((o) => o.cycle_id === c.id)
              const n = getNumbers(os, intake.filter((r) => r.cycle_id === c.id))
              return (
                <tr key={c.id}>
                  <td>{formatCycle(c.week_start)}</td>
                  <td>{c.status}</td>
                  <td>{os.length}</td>
                  <td>{money(n.revenue)}</td>
                  <td>{money(n.cost)}</td>
                  <td>{money(n.profit)}</td>
                  <td>
                    <button onClick={() => setSelectedId(c.id)}>View</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
