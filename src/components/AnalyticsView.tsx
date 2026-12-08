import { useState } from 'react'
import { useAnalytics } from '../lib/queries'
import { useIsPhone } from '../lib/useIsPhone'
import { money, titleCase } from '../lib/format'
import Amount from './Amount'
import PagedTable from './PagedTable'
import type { TableFilter } from './PagedTable'
import Badge from './ui/Badge'
import Button from './ui/Button'
import Card from './ui/Card'
import CompactCard from './ui/CompactCard'
import Icon from './ui/Icon'
import Tooltip from './ui/Tooltip'
import WeekPicker from './ui/WeekPicker'
import { formatCycle } from '../lib/cycleDates'
import PageSkeleton from './ui/Skeleton'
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

// the kg of an amount (20 of "0.5kg" is 10)
function kgOf(qty: number, unit: string) {
  return qty * (parseFloat(unit) || 1)
}

// filter by amount (rows with qty and unit)
function amountFilter<T extends { qty: number; unit: string }>(): TableFilter<T> {
  return {
    all: 'Any Amount',
    options: [
      { value: 'small', label: 'Less than 10kg' },
      { value: 'medium', label: '10kg to 50kg' },
      { value: 'big', label: 'More than 50kg' },
    ],
    test: (r, v) => {
      const kg = kgOf(r.qty, r.unit)
      return v === 'small' ? kg < 10 : v === 'medium' ? kg >= 10 && kg <= 50 : kg > 50
    },
  }
}

// filter by money (the getter says which money of the row)
function moneyFilter<T>(get: (row: T) => number, all: string): TableFilter<T> {
  return {
    all,
    options: [
      { value: 'small', label: 'Under ₱1,000' },
      { value: 'medium', label: '₱1,000 to ₱5,000' },
      { value: 'big', label: 'Over ₱5,000' },
    ],
    test: (r, v) => {
      const n = get(r)
      return v === 'small' ? n < 1000 : v === 'medium' ? n >= 1000 && n <= 5000 : n > 5000
    },
  }
}

export default function AnalyticsView() {
  // all weeks, orders and harvest (loaded at the same time)
  const analyticsQuery = useAnalytics()
  const phone = useIsPhone()
  const cycles = analyticsQuery.data?.cycles ?? []
  const orders = analyticsQuery.data?.orders ?? []
  const intake = analyticsQuery.data?.intake ?? []

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [pickedWeek, setPickedWeek] = useState('') // week picker of the archive ('' = all)


  if (analyticsQuery.isLoading) return <PageSkeleton kind="analytics" />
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
  const gatheredList = Object.values(gathered)
    .sort((a, b) => b.qty - a.qty)
    .map((r, n) => ({ ...r, rank: n + 1 })) // the rank stays the same when the table is filtered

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
  const sellingList = Object.values(selling)
    .sort((a, b) => b.revenue - a.revenue)
    .map((r, n) => ({ ...r, rank: n + 1 }))

  // bill per customer
  const bills: Record<string, { name: string; orders: number; total: number }> = {}
  weekOrders.forEach((o) => {
    const name = o.suki?.full_name ?? 'Unknown'
    if (!bills[name]) bills[name] = { name, orders: 0, total: 0 }
    bills[name].orders += 1
    bills[name].total += o.order_items.reduce((s, i) => s + lineTotal(i), 0)
  })
  const billList = Object.values(bills).sort((a, b) => b.total - a.total)

  // one line per week for the archive
  const archive = cycles.map((c) => {
    const os = orders.filter((o) => o.cycle_id === c.id)
    const n = getNumbers(os, intake.filter((r) => r.cycle_id === c.id))
    return { cycle: c, orders: os.length, ...n }
  })

  // show another week: its numbers are at the top, so go up there
  function viewWeek(id: string) {
    setSelectedId(id)
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
  }

  return (
    <div>
      {/* which week is being viewed (after pressing View) */}
      {selectedId && (
        <Card className="viewing-week">
          {/* line 1: "Week" and the way back, line 2: the dates */}
          <div className="viewing-head">
            <strong>Week</strong>
            <Button variant="text" onClick={() => setSelectedId(null)}>
              Back to Current
            </Button>
          </div>
          <Badge kind="customer">{formatCycle(cycle.week_start).replace(' to ', ' - ')}</Badge>
        </Card>
      )}

      {/* money cards (on a phone: revenue and cost side by side, profit under them) */}
      <div className="split money-cards">
        <div className="box">
          <div className="label-info">
            Gross Revenue
            <Tooltip content={<div className="tip-title">Revenue is the billed amount. It does not show who has paid yet.</div>}>
              <Icon name="info" size={18} />
            </Tooltip>
          </div>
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
      <div className="split">
        <PagedTable
          title="Most Selling Produce"
          headers={['Rank', 'Veggie', 'Sold', 'Revenue']}
          rows={sellingList}
          rowKey={(r) => r.name + r.unit}
          searchText={(r) => r.name}
          searchPlaceholder="Search veggie"
          filters={[amountFilter<(typeof sellingList)[number]>(), moneyFilter<(typeof sellingList)[number]>((r) => r.revenue, 'Any Revenue')]}
          emptyText="No orders this week."
          summary="Veggies"
          renderCard={(r) => (
            <CompactCard title={'#' + r.rank + ' ' + r.name} aside={<strong>{money(r.revenue)}</strong>}>
              <span>
                Sold: <Amount qty={r.qty} unit={r.unit} />
              </span>
            </CompactCard>
          )}
          renderRow={(r) => (
            <>
              <td>
                <strong>#{r.rank}</strong>
              </td>
              <td>{r.name}</td>
              <td>
                <Amount qty={r.qty} unit={r.unit} />
              </td>
              <td>{money(r.revenue)}</td>
            </>
          )}
        />

        <PagedTable
          title="Most Gathered Produce"
          headers={['Rank', 'Veggie', 'Gathered', 'Cost']}
          rows={gatheredList}
          rowKey={(r) => r.name + r.unit}
          searchText={(r) => r.name}
          searchPlaceholder="Search veggie"
          filters={[amountFilter<(typeof gatheredList)[number]>(), moneyFilter<(typeof gatheredList)[number]>((r) => r.cost, 'Any Cost')]}
          emptyText="No harvest logged this week."
          summary="Veggies"
          renderCard={(r) => (
            <CompactCard title={'#' + r.rank + ' ' + r.name} aside={<strong>{money(r.cost)}</strong>}>
              <span>
                Gathered: <Amount qty={r.qty} unit={r.unit} />
              </span>
            </CompactCard>
          )}
          renderRow={(r) => (
            <>
              <td>
                <strong>#{r.rank}</strong>
              </td>
              <td>{r.name}</td>
              <td>
                <Amount qty={r.qty} unit={r.unit} />
              </td>
              <td>{money(r.cost)}</td>
            </>
          )}
        />
      </div>

      {/* bill per customer */}
      <PagedTable
        title="Consolidated Bills"
        headers={['Customer', 'Orders', 'Total Bill']}
        rows={billList}
        rowKey={(b) => b.name}
        searchText={(b) => b.name}
        searchPlaceholder="Search customer"
        filters={[
          {
            all: 'Any Orders',
            options: [
              { value: 'one', label: '1 Order' },
              { value: 'few', label: '2 to 3 Orders' },
              { value: 'many', label: '4 Orders or More' },
            ],
            test: (b, v) => (v === 'one' ? b.orders === 1 : v === 'few' ? b.orders >= 2 && b.orders <= 3 : b.orders >= 4),
          },
          moneyFilter<(typeof billList)[number]>((b) => b.total, 'Any Bill'),
        ]}
        emptyText="No orders this week."
        summary="Customers"
        renderCard={(b) => (
          <CompactCard title={b.name} aside={<strong>{money(b.total)}</strong>}>
            <span>
              {b.orders} {b.orders === 1 ? 'Order' : 'Orders'}
            </span>
          </CompactCard>
        )}
        renderRow={(b) => (
          <>
            <td>{b.name}</td>
            <td>{b.orders}</td>
            <td>{money(b.total)}</td>
          </>
        )}
      />

      {/* all weeks */}
      <PagedTable
        title="Weekly Archive"
        titleAside={
          <Badge kind="customer">
            Total: {archive.length} {archive.length === 1 ? 'Week' : 'Weeks'}
          </Badge>
        }
        headers={['Week', 'Status', 'Orders', 'Revenue', 'Cost', 'Profit', '']}
        rows={archive}
        rowKey={(w) => w.cycle.id}
        searchText={(w) => formatCycle(w.cycle.week_start)}
        searchPlaceholder="Search week"
        customSearch={{
          box: (
            <WeekPicker
              key="weeks"
              className="log-search"
              weeks={cycles.map((c) => ({ id: c.id, start: c.week_start, status: c.status, closedAt: c.closed_at }))}
              value={pickedWeek}
              onChange={setPickedWeek}
            />
          ),
          test: (w) => !pickedWeek || w.cycle.id === pickedWeek,
          active: !!pickedWeek,
          clear: () => setPickedWeek(''),
        }}
        filters={[
          {
            all: 'Any Status',
            options: [...new Set(cycles.map((c) => c.status))].map((s) => ({ value: s, label: titleCase(s) })),
            test: (w, v) => w.cycle.status === v,
          },
          {
            all: 'Profit or Loss',
            options: [
              { value: 'profit', label: 'Profit' },
              { value: 'loss', label: 'Loss' },
            ],
            test: (w, v) => (v === 'profit' ? w.profit >= 0 : w.profit < 0),
          },
        ]}
        emptyText="No weeks yet."
        summary="Weeks"
        perPage={phone ? 5 : 10} // the phone cards are tall
        renderCard={(w) => (
          // line 1: week and status, lines 2 and 3: a small 2 x 2 table, line 4: View
          <CompactCard title={formatCycle(w.cycle.week_start)} aside={titleCase(w.cycle.status)} className="week-card">
            <div className="week-table">
              <span>
                Revenue: <strong>{money(w.revenue)}</strong>
              </span>
              <span>
                Cost: <strong>{money(w.cost)}</strong>
              </span>
              <span>
                Orders: <strong>{w.orders}</strong>
              </span>
              <span>
                Profit: <strong>{money(w.profit)}</strong>
              </span>
            </div>
            <Button variant="text" onClick={() => viewWeek(w.cycle.id)}>
              View
            </Button>
          </CompactCard>
        )}
        renderRow={(w) => (
          <>
            <td>{formatCycle(w.cycle.week_start)}</td>
            <td>{titleCase(w.cycle.status)}</td>
            <td>{w.orders}</td>
            <td>{money(w.revenue)}</td>
            <td>{money(w.cost)}</td>
            <td>{money(w.profit)}</td>
            <td>
              <button onClick={() => viewWeek(w.cycle.id)}>View</button>
            </td>
          </>
        )}
      />
    </div>
  )
}
