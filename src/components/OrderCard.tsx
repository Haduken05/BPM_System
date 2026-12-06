import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { STATUS_LABELS } from '../lib/status'
import { money, titleCase } from '../lib/format'
import { orderTotal, packStatus, PACK_STATUS_TEXT } from '../lib/orders'
import type { PackStatus } from '../lib/orders'
import type { OrderFull } from '../types'
import Badge from './ui/Badge'
import Button from './ui/Button'
import Card from './ui/Card'
import Icon from './ui/Icon'
import Tooltip from './ui/Tooltip'
import type { IconName } from './ui/Icon'
import ProgressStepper from './ProgressStepper'
import CustomerDetailsModal from './CustomerDetailsModal'
import NumberInput from './ui/NumberInput'

// lines shown at once (the height of 5 lines is in index.css)
const LINES_PER_SET = 5

// the picture for each way a line can be packed (colors are in index.css)
const PACK_ICONS: Record<PackStatus, IconName> = {
  same: 'check', // green: packed the same as ordered
  more: 'triangle', // orange: packed more than ordered
  less: 'circle', // yellow: packed less than ordered
  none: 'x', // red: nothing packed yet
}

type Props = {
  order: OrderFull
  packing: boolean // is this order in packing mode (the page decides, so only one at a time)
  onPacking: (open: boolean) => void
  onStatus: (id: string, status: string) => void | Promise<void>
  onChanged: () => void
}

// one order box: lines, total, progress, packed weights
export default function OrderCard({ order, packing, onPacking, onStatus, onChanged }: Props) {
  const editing = packing
  const [weights, setWeights] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [showCustomer, setShowCustomer] = useState(false)
  const linesRef = useRef<HTMLDivElement>(null)
  const [set, setSet] = useState(0) // which set of 5 lines is showing

  // open the weight form, start with the saved weights
  function startEditing() {
    const start: Record<string, string> = {}
    order.order_items.forEach((i) => {
      start[i.id] = i.packed_qty === null ? '' : String(i.packed_qty)
    })
    setWeights(start)
    setError('')
    onPacking(true)
  }

  // save packed weights (empty = not weighed yet)
  async function saveWeights() {
    if (!supabase) return

    // check the numbers first
    for (const i of order.order_items) {
      const value = weights[i.id]
      if (value !== '' && !(Number(value) >= 0)) {
        setError('Weights must be 0 or more.')
        return
      }
    }

    setSaving(true)
    setError('')
    const results = await Promise.all(
      order.order_items.map((i) =>
        supabase!
          .from('order_items')
          .update({ packed_qty: weights[i.id] === '' ? null : Number(weights[i.id]) })
          .eq('id', i.id)
      )
    )
    setSaving(false)

    const failed = results.find((r) => r.error)
    if (failed?.error) {
      setError(failed.error.message)
      return
    }
    // every line weighed: an order that is still confirmed or sourcing becomes "Packed"
    const allWeighed = order.order_items.every((i) => Number(weights[i.id]) > 0)
    if (allWeighed && (order.status === 'confirmed' || order.status === 'sourcing')) {
      await onStatus(order.id, 'packed')
    }
    onPacking(false)
    onChanged()
  }

  // is any packed weight saved (going back to step 1 erases them)
  const hasSavedWeights = order.order_items.some((i) => i.packed_qty !== null)

  // change the step with an arrow. Going back from Sourcing to Order Confirmed erases the packed weights.
  async function changeStep(status: string) {
    if (order.status === 'sourcing' && status === 'confirmed' && hasSavedWeights) {
      const { error } = await supabase!
        .from('order_items')
        .update({ packed_qty: null })
        .in('id', order.order_items.map((i) => i.id))
      if (error) {
        setError(error.message)
        return
      }
    }
    onPacking(false) // close the packing card if it was open
    await onStatus(order.id, status)
    onChanged()
  }

  // are there packed weights saved already
  const hasWeights = order.order_items.every((i) => Number(i.packed_qty) > 0)

  // lines in A to Z order of the veggie name (the same order in both cards)
  const items = [...order.order_items].sort(
    (a, b) =>
      a.variants.vegetables.name.localeCompare(b.variants.vegetables.name) ||
      titleCase(a.variants.quality).localeCompare(titleCase(b.variants.quality)) ||
      titleCase(a.variants.size).localeCompare(titleCase(b.variants.size))
  )

  // paging only when normal (in packing mode all lines show, so both cards line up)
  const paged = !editing && items.length > LINES_PER_SET
  const setCount = Math.ceil(items.length / LINES_PER_SET)
  // the lines cut into sets of 5 (the last set is what is left, nothing repeats)
  const sets = Array.from({ length: setCount }, (_, n) => items.slice(n * LINES_PER_SET, (n + 1) * LINES_PER_SET))

  // one line of the order: check, qty, unit, veggie, variant, size
  function renderLine(i: (typeof items)[number]) {
    return (
        <div className="order-line" key={i.id}>
          <Tooltip
            content={
              <>
                <div className="tip-title">{PACK_STATUS_TEXT[packStatus(i.ordered_qty, i.packed_qty)]}</div>
                <div className="tip-row">
                  <span>Packed:</span>
                  <span>{i.packed_qty === null ? 'not yet' : i.packed_qty + ' x ' + i.variants.unit}</span>
                </div>
                <div className="tip-row">
                  <span>Ordered:</span>
                  <span>
                    {i.ordered_qty} x {i.variants.unit}
                  </span>
                </div>
              </>
            }
          >
            <span className={'col-check check-' + packStatus(i.ordered_qty, i.packed_qty)}>
              <Icon name={PACK_ICONS[packStatus(i.ordered_qty, i.packed_qty)]} size={20} />
            </span>
          </Tooltip>
          <span className="col-qty">{i.packed_qty ?? i.ordered_qty}</span>
          <span className="col-sep">-</span>
          <span className="col-unit">{i.variants.unit}</span>
          <strong className="col-veggie">{i.variants.vegetables.name}</strong>
          <span className="col-variant">{titleCase(i.variants.quality)}</span>
          <span className="col-sep">|</span>
          <span className="col-size">{titleCase(i.variants.size)}</span>
        </div>
    )
  }

  // the mouse wheel moves one set (only while there is a next or a previous set)
  useEffect(() => {
    const box = linesRef.current
    if (!box || !paged) return
    let waiting = false
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return // a sideways swipe works by itself
      const at = Math.round(box.scrollLeft / box.clientWidth)
      const to = at + (e.deltaY > 0 ? 1 : -1)
      if (to < 0 || to >= setCount) return // no more sets: the page scrolls
      e.preventDefault()
      if (waiting) return
      waiting = true
      box.scrollTo({ left: to * box.clientWidth, behavior: 'smooth' })
      setTimeout(() => (waiting = false), 450)
    }
    box.addEventListener('wheel', onWheel, { passive: false })
    return () => box.removeEventListener('wheel', onWheel)
  }, [paged, setCount])

  return (
    <div className={'order-pair' + (editing ? ' editing' : '')}>
    <Card className="order-card">
      <div className="order-head">
        <div>
          <div className="order-code">{order.code}</div>
          <h3>{order.suki?.full_name}</h3>
        </div>
        <div>
          {order.is_pahabol && <Badge kind="pahabol">Pahabol</Badge>}{' '}
          <Badge kind={'status-' + order.status}>{STATUS_LABELS[order.status]}</Badge>
        </div>
      </div>

      {/* one row per veggie, in columns: qty - unit veggie variant | size */}
      {paged ? (
        // more than 5 lines: sets of 5 side by side, they slide left and right
        <div className="lines-slider" ref={linesRef} onScroll={(e) => setSet(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          {sets.map((group, n) => (
            <div className="order-lines" key={n}>
              {group.map((i) => renderLine(i))}
            </div>
          ))}
        </div>
      ) : (
        <div className="order-lines">{items.map((i) => renderLine(i))}</div>
      )}

      {/* circles: which set is showing (click one to go there) */}
      {paged && (
        <div className="set-dots">
          {Array.from({ length: setCount }, (_, n) => (
            <button
              key={n}
              type="button"
              className={'set-dot' + (n === set ? ' on' : '')}
              aria-label={'Show orders ' + (n * LINES_PER_SET + 1) + ' to ' + Math.min((n + 1) * LINES_PER_SET, items.length)}
              onClick={() =>
                linesRef.current?.scrollTo({ left: n * linesRef.current.clientWidth, behavior: 'smooth' })
              }
            />
          ))}
        </div>
      )}

      <div className="order-total">
        <span>Total</span>
        <strong>{money(orderTotal(order))}</strong>
      </div>

      {/* progress dropdown and packed weights on one row */}
      <div className={'order-actions' + (editing ? ' editing' : order.status === 'packed' ? ' two' : '')}>
        <ProgressStepper
          code={order.code}
          status={order.status}
          hasWeights={hasWeights}
          hasSavedWeights={hasSavedWeights}
          onChange={changeStep}
        />
        {editing ? (
          <>
            <Button onClick={saveWeights} disabled={saving}>
              {saving ? 'Saving...' : 'Save Weights'}
            </Button>
            <Button variant="danger" onClick={() => onPacking(false)}>
              Cancel
            </Button>
          </>
        ) : order.status === 'sourcing' ? (
          // step 2: weigh the veggies
          <Button variant="outline" onClick={startEditing}>
            Enter Packed Weights
          </Button>
        ) : order.status === 'packed' ? (
          // step 3: check the customer, then send it out
          <>
            <Button variant="outline" onClick={() => setShowCustomer(true)}>
              See Customer Details
            </Button>
            <Button onClick={() => onStatus(order.id, 'out_for_delivery')}>Deliver</Button>
          </>
        ) : order.status === 'out_for_delivery' ? (
          // step 4: on the way
          <Button variant="outline" disabled>
            Delivering...
          </Button>
        ) : null /* step 1 (Order Confirmed) and step 5 (Delivered): no button */}
      </div>
      {error && <p>{error}</p>}
    </Card>

    <CustomerDetailsModal open={showCustomer} order={order} onClose={() => setShowCustomer(false)} />

    {/* beside the order: a dashed card to type the packed weights */}
    {editing && (
      <Card className="packed-card">
        {/* top: customer on the left, label on the right */}
        <div className="order-head">
          <div>
            <div className="order-code">{order.code}</div>
            <h3>{order.suki?.full_name}</h3>
          </div>
          <Badge kind="status-packed">Packing Weights</Badge>
        </div>

        {/* one row per veggie: [box] x unit - veggie variant | size */}
        <div className="packed-lines">
          {items.map((i) => (
            <div className="packed-line" key={i.id}>
              <span className="packed-box">
                <NumberInput
                  aria-label={'Packed weight of ' + i.variants.vegetables.name}
                  placeholder="packed"
                  value={weights[i.id] ?? ''}
                  onChange={(value) => setWeights({ ...weights, [i.id]: value })}
                />
              </span>
              <span className="col-sep">x</span>
              <span className="col-unit">{i.variants.unit}</span>
              <span className="col-sep">-</span>
              <strong className="col-veggie">{i.variants.vegetables.name}</strong>
              <span className="col-variant">{titleCase(i.variants.quality)}</span>
              <span className="col-sep">|</span>
              <span className="col-size">{titleCase(i.variants.size)}</span>
            </div>
          ))}
        </div>
      </Card>
    )}
    </div>
  )
}
