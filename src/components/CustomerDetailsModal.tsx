import { formatPhone } from '../lib/phone'
import { money } from '../lib/format'
import { orderTotal } from '../lib/orders'
import type { OrderFull } from '../types'
import Button from './ui/Button'
import Modal from './ui/Modal'
import StatGrid from './ui/StatGrid'

type Props = {
  open: boolean
  order: OrderFull
  onClose: () => void
}

// the customer's details, to check before the order goes out for delivery
export default function CustomerDetailsModal({ open, order, onClose }: Props) {
  const c = order.suki
  const rows: [string, string | null | undefined][] = [
    ['Name', c?.full_name],
    ['Messenger name', c?.messenger_name],
    ['Contact', c?.contact && formatPhone(c.contact)],
    ['Address', c?.address],
    ['Delivery notes', c?.delivery_notes],
  ]

  return (
    <Modal open={open} title="Customer details" onClose={onClose}>
      <p className="hint">
        Order <strong>{order.code}</strong>. Check these before it goes out for delivery.
      </p>
      {/* one line each: label on the left, value on the right */}
      <div className="details-list">
        <StatGrid
          plain
          items={rows.map(([label, value]) => ({ label, value: <span className="keep-lines">{value || '-'}</span> }))}
        />
        <div className="details-total">
          <span>Order total</span>
          <strong>{money(orderTotal(order))}</strong>
        </div>
      </div>
      <div className="modal-actions">
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  )
}
