import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { STATUS_LABELS } from '../lib/status'
import { fractionQty, kgText, money, parseWeight, qtyText, titleCase, unitLabel, unitSuffix } from '../lib/format'
import { billedQty, isPending, orderTotal, packStatus, PACK_STATUS_TEXT } from '../lib/orders'
import type { PackStatus } from '../lib/orders'
import type { OrderFull } from '../types'
import Badge from './ui/Badge'
import Button from './ui/Button'
import Card from './ui/Card'
import CompactCard from './ui/CompactCard'
import { useIsPhone } from '../lib/useIsPhone'
import Icon from './ui/Icon'
import SlidePages from './ui/SlidePages'
import Tooltip from './ui/Tooltip'
import type { IconName } from './ui/Icon'
import ProgressStepper from './ProgressStepper'
import CustomerDetailsModal from './CustomerDetailsModal'
import PackReasonModal, { offLines } from './PackReasonModal'
import type { PackLine } from './PackReasonModal'
import KgInput from './ui/KgInput'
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
  onStatus: (id: string, status: string, reason?: string) => void | Promise<void>
  onChanged: () => void
}

// one order box: lines, total, progress, packed weights
export default function OrderCard({ order, packing, onPacking, onStatus, onChanged }: Props) {
  const phone = useIsPhone()
  const editing = packing
  const [weights, setWeights] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [showCustomer, setShowCustomer] = useState(false)
  const [packAsk, setPackAsk] = useState<PackLine[] | null>(null) // weights that differ, waiting for a reason

  // open the weight form, start with the saved weights
  function startEditing() {
    const start: Record<string, string> = {}
    order.order_items.forEach((i) => {
      start[i.id] = i.packed_qty === null ? '' : kgText(Number(i.packed_qty))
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
      if (value !== '' && !(parseWeight(value) >= 0)) {
        setError('Weights must be 0 or more.')
        return
      }
      // packing more than ordered is not allowed (same or less only; per-piece lines are weighed, so they are skipped)
      if (!i.by_piece && parseWeight(value) > Number(i.ordered_qty) + 0.0001) {
        setError('You can not pack more than ordered. Pack the exact amount or less.')
        return
      }
    }

    setSaving(true)
    setError('')
    const results = await Promise.all(
      order.order_items.map((i) =>
        supabase!
          .from('order_items')
          .update({ packed_qty: weights[i.id] === '' ? null : parseWeight(weights[i.id]) })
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
    const allWeighed = order.order_items.every((i) => parseWeight(weights[i.id] ?? '') > 0)
    if (allWeighed && (order.status === 'confirmed' || order.status === 'sourcing')) {
      // not exact: ask why first (the weights are already saved)
      const off = offLines(order.order_items, (id) => parseWeight(weights[id] ?? ''))
      if (off.length > 0) {
        setPackAsk(off)
        onChanged()
        return
      }
      await onStatus(order.id, 'packed')
    }
    onPacking(false)
    onChanged()
  }

  // is any packed weight saved (going back to step 1 erases them)
  const hasSavedWeights = order.order_items.some((i) => i.packed_qty !== null)

  // change the step with an arrow. Going back from Sourcing to Order Confirmed erases the packed weights.
  async function changeStep(status: string) {
    // the arrow to Packed: weights that differ need a reason
    if (order.status === 'sourcing' && status === 'packed') {
      const off = offLines(order.order_items, (id) => Number(order.order_items.find((i) => i.id === id)?.packed_qty))
      if (off.length > 0) {
        setPackAsk(off)
        return
      }
    }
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

  // the mark that says how a line was packed (hover or tap it for the numbers)
  function packCheck(i: (typeof items)[number]) {
    return (
    <Tooltip
      content={
        <>
          <div className="tip-title">{PACK_STATUS_TEXT[packStatus(i.ordered_qty, i.packed_qty, i.by_piece)]}</div>
          <div className="tip-row">
            <span>Packed:</span>
            <span>{i.packed_qty === null ? 'not yet' : i.by_piece ? i.packed_qty + ' kg' : i.packed_qty + ' x ' + unitLabel(i.variants.unit)}</span>
          </div>
          <div className="tip-row">
            <span>Ordered:</span>
            <span>
              {i.by_piece ? i.ordered_qty + ' piece' : i.ordered_qty + ' x ' + unitLabel(i.variants.unit)}
            </span>
          </div>
          {/* the order's reason, on every mark */}
          {order.pack_reason && <div className="tip-reason">Weight reason: {order.pack_reason}</div>}
        </>
      }
    >
      <span className={'col-check check-' + packStatus(i.ordered_qty, i.packed_qty, i.by_piece)}>
        <Icon name={PACK_ICONS[packStatus(i.ordered_qty, i.packed_qty, i.by_piece)]} size={20} />
      </span>
    </Tooltip>
    )
  }

  // the words of a line: a per-piece line is "3 piece" until it is weighed, then its kg and pieces
  // kilos are written as fractions (4¾, ½), other numbers as they are
  const isKg = (i: (typeof items)[number]) => (i.by_piece ? i.packed_qty !== null : unitSuffix(i.variants.unit) === 'kg')
  const lineQty = (i: (typeof items)[number]) => (isKg(i) ? fractionQty(Number(i.packed_qty ?? i.ordered_qty)) : i.packed_qty ?? i.ordered_qty)
  const lineUnit = (i: (typeof items)[number]) =>
    !i.by_piece ? (isKg(i) ? 'kg' : unitLabel(i.variants.unit)) : i.packed_qty === null ? 'piece' : 'kg (' + i.ordered_qty + ' pcs)'
  // a per-piece line has no price until it is weighed
  const linePrice = (i: (typeof items)[number]) => (isPending(i) ? 'after weighing' : money(billedQty(i) * i.unit_price))
  const hasPending = order.order_items.some((i) => isPending(i))

  // the box for the packed weight of one line (the same box on a phone and a wide screen)
  function weightBox(i: (typeof items)[number]) {
    const props = {
      'aria-label': 'Packed weight of ' + i.variants.vegetables.name,
      placeholder: i.by_piece ? 'Total weight' : 'packed', // a piece line: the weight of ALL its pieces together
      value: weights[i.id] ?? '',
      onChange: (value: string) => setWeights({ ...weights, [i.id]: value }),
    }
    // kilos: type 3/4 or 4 1/2 or a scale reading like 1.2. Other units: a number.
    if (i.by_piece || unitSuffix(i.variants.unit) === 'kg') return <KgInput {...props} decimals suffix="kg" />
    return <NumberInput {...props} suffix={unitSuffix(i.variants.unit)} />
  }
  // what was ordered, written next to the box
  const orderedText = (i: (typeof items)[number]) => (i.by_piece ? i.ordered_qty + ' pcs' : qtyText(Number(i.ordered_qty), i.variants.unit))

  // one line of the order: check, qty, unit, veggie, variant, size
  function renderLine(i: (typeof items)[number]) {
    // phone: a small card instead of the columns
    if (phone) {
      return (
        <CompactCard
          key={i.id}
          className="line-card"
          title={
            <>
              {packCheck(i)} {i.variants.vegetables.name}
            </>
          }
          aside={<strong>{linePrice(i)}</strong>}
        >
          <span>
            {i.by_piece || isKg(i) ? lineQty(i) + ' ' + lineUnit(i) : lineQty(i) + ' x ' + lineUnit(i)}
          </span>
          <span>
            {titleCase(i.variants.quality)} | {titleCase(i.variants.size)}
          </span>
        </CompactCard>
      )
    }

    return (
        <div className="order-line" key={i.id}>
          {packCheck(i)}
          <span className="col-qty">{lineQty(i)}</span>
          <span className="col-sep">-</span>
          <span className="col-unit">{lineUnit(i)}</span>
          <strong className="col-veggie">{i.variants.vegetables.name}</strong>
          <span className="col-variant">{titleCase(i.variants.quality)}</span>
          <span className="col-sep">|</span>
          <span className="col-size">{titleCase(i.variants.size)}</span>
          <span className="col-sep">-</span>
          <span className="col-price">{linePrice(i)}</span>
        </div>
    )
  }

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
        // more than 5 lines: sets of 5 side by side, they slide left and right (circles under them)
        <SlidePages
          className="lines-slider"
          dotLabel={(n) =>
            'Show orders ' + (n * LINES_PER_SET + 1) + ' to ' + Math.min((n + 1) * LINES_PER_SET, items.length)
          }
          pages={sets.map((group) => (
            <div className="order-lines">{group.map((i) => renderLine(i))}</div>
          ))}
        />
      ) : (
        <div className="order-lines">{items.map((i) => renderLine(i))}</div>
      )}

      <div className="order-total">
        <span>Total</span>
        <strong>{money(orderTotal(order))}</strong>
      </div>
      {hasPending && <p className="hint pending-note">Per-piece items are priced after weighing, so they are not in the total yet.</p>}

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
            <Button
              variant="danger"
              onClick={() => {
                setError('') // the error goes away with Cancel
                onPacking(false)
              }}
            >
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
              {phone ? 'Customer Details' : 'See Customer Details'}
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
      {error && <p className="card-error">{error}</p>}
    </Card>

    {packAsk && (
      <PackReasonModal
        code={order.code}
        lines={packAsk}
        onCancel={() => {
          setPackAsk(null)
          setError('')
          onPacking(false) // stays in Sourcing, the weights are kept
        }}
        onConfirm={async (reason) => {
          setPackAsk(null)
          await onStatus(order.id, 'packed', reason)
          onPacking(false)
          onChanged()
        }}
      />
    )}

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
          <div className="packed-badges">
            {/* a hint box (not an "i") that says how to type kilos */}
            <Tooltip
              content={
                <>
                  <div className="tip-title">How to type kilos</div>
                  <div className="tip-head">
                    <span>You type</span>
                    <span>It means</span>
                  </div>
                  <div className="tip-row">
                    <span>1/4</span>
                    <span>¼ kg</span>
                  </div>
                  <div className="tip-row">
                    <span>1/2</span>
                    <span>½ kg</span>
                  </div>
                  <div className="tip-row">
                    <span>3/4</span>
                    <span>¾ kg</span>
                  </div>
                  <div className="tip-row">
                    <span>2 1/2</span>
                    <span>2½ kg</span>
                  </div>
                  <div className="tip-row">
                    <span>1.2</span>
                    <span>1.2 kg</span>
                  </div>
                  <div className="tip-note">Whole number and fraction together? Leave a space: 2 1/2</div>
                </>
              }
            >
              <span className="kg-hint" role="img" aria-label="How to type kilos">
                ½
              </span>
            </Tooltip>
            <Badge kind="status-packed">Packing Weights</Badge>
          </div>
        </div>

        {phone ? (
          // phone: a small card per veggie, the box under its name
          <div className="compact-list">
            {items.map((i) => (
              <CompactCard
                key={i.id}
                className="packed-compact"
                title={i.variants.vegetables.name}
                aside={titleCase(i.variants.quality) + ' | ' + titleCase(i.variants.size)}
              >
                <span>Ordered: {orderedText(i)}</span>
                {weightBox(i)}
              </CompactCard>
            ))}
          </div>
        ) : (
          // one row per veggie: [box] ordered - veggie variant | size
          <div className="packed-lines">
            {items.map((i) => (
              <div className="packed-line" key={i.id}>
                <span className="packed-box">{weightBox(i)}</span>
                <span className="col-sep" /> {/* keeps the 8 columns of the grid */}
                <span className="col-unit">{i.by_piece ? 'of ' + orderedText(i) : orderedText(i)}</span>
                <span className="col-sep">-</span>
                <strong className="col-veggie">{i.variants.vegetables.name}</strong>
                <span className="col-variant">{titleCase(i.variants.quality)}</span>
                <span className="col-sep">|</span>
                <span className="col-size">{titleCase(i.variants.size)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    )}
    </div>
  )
}
