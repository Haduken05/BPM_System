import { useState } from 'react'
import type { OrderFull } from '../types'
import Card from './ui/Card'
import Pagination from './ui/Pagination'

// veggies shown on one page (2 columns of 5)
const PER_PAGE = 10

// "Needed the Most": total amount ordered per veggie, ranked
export default function DemandSummary({ orders }: { orders: OrderFull[] }) {
  const [page, setPage] = useState(0)

  // add up the ordered amount per veggie and unit
  const totals: Record<string, { name: string; unit: string; qty: number }> = {}
  orders.forEach((o) =>
    o.order_items.forEach((i) => {
      const name = i.variants.vegetables.name
      const unit = i.variants.unit
      const key = name + '|' + unit
      if (!totals[key]) totals[key] = { name, unit, qty: 0 }
      totals[key].qty += i.ordered_qty
    })
  )

  // biggest first
  const list = Object.values(totals).sort((a, b) => b.qty - a.qty)
  const biggest = list.length > 0 ? list[0].qty : 1

  // the veggies of the current page (the rank keeps counting on the next pages)
  const pageCount = Math.ceil(list.length / PER_PAGE)
  const current = Math.min(page, Math.max(pageCount - 1, 0))
  const shown = list.slice(current * PER_PAGE, (current + 1) * PER_PAGE)

  // always 10 slots: an empty slot is drawn as a hollow card
  const slots = Array.from({ length: PER_PAGE }, (_, n) => shown[n] ?? null)

  return (
    <Card className="demand-card">
      <h2>Needed the Most</h2>
      <div className="demand-list">
        {slots.map((t, n) => {
          const rank = current * PER_PAGE + n + 1
          if (!t) {
            return (
              <div className="demand-row empty" key={'empty' + n}>
                <span className="demand-rank">{rank}</span>
              </div>
            )
          }
          return (
            <div className="demand-row" key={t.name + t.unit}>
              <span className="demand-rank">{rank}</span>
              <strong className="demand-name" title={t.name}>
                {t.name}
              </strong>
              <div className="demand-bar">
                <div className="demand-fill" style={{ width: (t.qty / biggest) * 100 + '%' }} />
              </div>
              <span className="demand-qty">
                {t.qty} x {t.unit}
              </span>
            </div>
          )
        })}
      </div>
      <Pagination
        page={current}
        pageCount={pageCount}
        onPage={setPage}
        summary={shown.length + ' Showing Veggies'}
      />
    </Card>
  )
}
