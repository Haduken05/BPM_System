import type { OrderFull } from '../types'

// "Needed the Most": total amount ordered per veggie
export default function DemandSummary({ orders }: { orders: OrderFull[] }) {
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

  return (
    <div className="box">
      <h2>Needed the Most</h2>
      <p>Total ordered this week. Use this for the Saturday supplier order.</p>
      {list.map((t) => (
        <div key={t.name + t.unit}>
          <strong>{t.name}</strong>: {t.qty} x {t.unit}
        </div>
      ))}
      {list.length === 0 && <p>No orders yet.</p>}
    </div>
  )
}
