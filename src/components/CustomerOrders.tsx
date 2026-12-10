import { useQuery } from '@tanstack/react-query'
import { getDb, useCycle } from '../lib/queries'
import { STATUS_LABELS } from '../lib/status'
import { useIsPhone } from '../lib/useIsPhone'
import Badge from './ui/Badge'
import CompactCard from './ui/CompactCard'
import PageSkeleton from './ui/Skeleton'
import { money } from '../lib/format'
import { billedQty } from '../lib/orders'

type OrderRow = {
  id: string
  code: string
  status: string
  is_pahabol: boolean
  order_items: { ordered_qty: number; packed_qty: number | null; unit_price: number; by_piece: boolean }[]
}

// orders of one customer in the current weekly cycle
export default function CustomerOrders({ sukiId }: { sukiId: string }) {
  const phone = useIsPhone()
  const cycleQuery = useCycle()
  const cycleId = cycleQuery.data?.id

  // get orders of this week
  const ordersQuery = useQuery({
    queryKey: ['customerOrders', sukiId, cycleId],
    enabled: !!cycleId,
    queryFn: async () => {
      const { data, error } = await getDb()
        .from('orders')
        .select('id, code, status, is_pahabol, order_items(ordered_qty, packed_qty, unit_price, by_piece)')
        .eq('suki_id', sukiId)
        .eq('cycle_id', cycleId!)
        .order('created_at')
      if (error) throw error
      return data as OrderRow[]
    },
  })
  const orders = ordersQuery.data ?? []

  // bill = packed weight if packed, else ordered weight, times price
  function getBill(order: OrderRow) {
    return order.order_items.reduce(
      (sum, i) => sum + billedQty(i) * i.unit_price,
      0
    )
  }

  const total = orders.reduce((sum, o) => sum + getBill(o), 0)

  if (cycleQuery.isLoading || ordersQuery.isLoading) return <PageSkeleton kind="lines" />
  if (ordersQuery.error) return <p>{ordersQuery.error.message}</p>
  if (orders.length === 0) return <p>No orders this week.</p>

  // wide screen: a table
  if (!phone) {
    return (
      <div>
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Status</th>
              <th>Bill</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>
                  {o.code} {o.is_pahabol && '(Pahabol)'}
                </td>
                <td>{STATUS_LABELS[o.status]}</td>
                <td>{money(getBill(o))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="history-total wide">
          <strong>Orders: {orders.length}</strong>
          <strong>Running bill: {money(total)}</strong>
        </div>
      </div>
    )
  }

  // phone: small cards, code and bill, then the status
  return (
    <div className="order-history">
      <div className="order-cards">
        {orders.map((o) => (
          <CompactCard key={o.id} title={o.code} aside={<strong>{money(getBill(o))}</strong>}>
            <Badge kind={'status-' + o.status}>{STATUS_LABELS[o.status]}</Badge>
            {o.is_pahabol && <Badge kind="pahabol">Pahabol</Badge>}
          </CompactCard>
        ))}
      </div>
      <div className="history-total">
        <span>
          Orders: <strong>{orders.length}</strong>
        </span>
        <span>
          Running bill: <strong>{money(total)}</strong>
        </span>
      </div>
    </div>
  )
}
