import { useState } from 'react'
import type { OrderFull } from '../types'
import Amount from './Amount'
import Card from './ui/Card'
import Pagination from './ui/Pagination'
import { useIsPhone } from '../lib/useIsPhone'

// veggies shown on one page (2 columns of 5)
const PER_PAGE = 10

// "Needed the Most": total amount ordered per veggie, ranked
export default function DemandSummary({ orders }: { orders: OrderFull[] }) {
  const phone = useIsPhone()
  const [page, setPage] = useState(0)

  // add up the ordered amount per veggie and unit
  const totals: Record<string, { name: string; unit: string; qty: number; kg: number }> = {}
  orders.forEach((o) =>
    o.order_items.forEach((i) => {
      if (i.by_piece) return // pieces have no known kg until they are weighed
      const name = i.variants.vegetables.name
      const unit = i.variants.unit
      const key = name + '|' + unit
      if (!totals[key]) totals[key] = { name, unit, qty: 0, kg: 0 }
      totals[key].qty += i.ordered_qty
      totals[key].kg += i.ordered_qty * (parseFloat(unit) || 1) // the real kg (20 x 0.5kg is 10kg)
    })
  )

  // biggest first
  const list = Object.values(totals).sort((a, b) => b.kg - a.kg)
  const biggest = list.length > 0 ? list[0].kg : 1

  // the veggies of the current page (the rank keeps counting on the next pages)
  const pageCount = Math.ceil(list.length / PER_PAGE)
  const current = Math.min(page, Math.max(pageCount - 1, 0))
  const shown = list.slice(current * PER_PAGE, (current + 1) * PER_PAGE)

  // wide screen: always 10 slots (an empty one is a hollow card). Phone: only the real ones
  const slots = Array.from({ length: phone ? shown.length : PER_PAGE }, (_, n) => shown[n] ?? null)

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
                <div className="demand-fill" style={{ width: (t.kg / biggest) * 100 + '%' }} />
              </div>
              <span className="demand-qty">
                <Amount qty={t.qty} unit={t.unit} />
              </span>
            </div>
          )
        })}
      </div>
      {phone && list.length === 0 && <p className="hint">Nothing ordered yet.</p>}
      <Pagination
        page={current}
        pageCount={pageCount}
        onPage={setPage}
        summary={shown.length + ' Showing Veggies'}
      />
    </Card>
  )
}
