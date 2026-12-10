import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useCustomers, useCycle, useVeggiesWithPrices } from '../lib/queries'
import type { Suki } from '../types'
import { fractionQty, money, qtyText, titleCase, unitSuffix } from '../lib/format'
import { trackLink } from '../lib/site'
import { addedLines } from '../lib/units'
import CustomerPicker from '../components/CustomerPicker'
import PastePad from '../components/PastePad'
import ProduceEncoder from '../components/ProduceEncoder'
import NoCycle from '../components/NoCycle'
import LockedVeggies from '../components/LockedVeggies'
import { DRAFT_KEY, readDraft } from '../lib/draft'
import { useHeight, useWide } from '../lib/useHeight'
import { useIsPhone } from '../lib/useIsPhone'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import CompactCard from '../components/ui/CompactCard'
import Icon from '../components/ui/Icon'
import PageSkeleton from '../components/ui/Skeleton'
import ConfirmModal from '../components/ui/ConfirmModal'

export default function NewOrder() {
  const queryClient = useQueryClient()

  // these 3 load at the same time
  const cycleQuery = useCycle()
  const customersQuery = useCustomers()
  const veggiesQuery = useVeggiesWithPrices(true)

  const cycleId = cycleQuery.data?.id ?? null
  const customers = (customersQuery.data ?? []).filter((c) => c.active)
  const veggies = veggiesQuery.data ?? []
  const loading = cycleQuery.isLoading || customersQuery.isLoading || veggiesQuery.isLoading

  // the unfinished order saved in this browser (kept after a refresh)
  const [draft] = useState(readDraft)
  const [sukiId, setSukiId] = useState<string | null>(draft.sukiId)
  const [quantities, setQuantities] = useState<Record<string, number>>(draft.quantities)
  const [isPahabol, setIsPahabol] = useState(draft.isPahabol)
  const [showSummary, setShowSummary] = useState(false) // the summary opens with the Continue button
  const [locked, setLocked] = useState<string[]>(draft.locked) // locked veggies (Continue needs one)
  const [padText, setPadText] = useState(draft.padText) // the pasted messenger message
  const [padDone, setPadDone] = useState<number[]>(draft.padDone) // ticked lines

  // lines of the messenger pad and how many are ticked
  const padLines = padText.split('\n').map((l) => l.trim())
  const pad = {
    total: padLines.filter((l) => l).length,
    ticked: padDone.filter((i) => padLines[i]).length,
  }

  // heights: the produce card, what the pad wants, and the Continue block (measured at the side)
  const phone = useIsPhone() // a phone has no messenger paste pad
  const wide = useWide()
  const [produceRef, produceH] = useHeight()
  const [extrasRef, extrasH] = useHeight((el) => el.dataset.where === 'side')
  const [padNeed, setPadNeed] = useState(0)
  const onPadNeed = useCallback((px: number) => setPadNeed(px), [])
  // when the pad (plus the Continue block) is as tall as the produce card, the Continue block moves under both
  const padFull = wide && produceH > 0 && padNeed + Math.max(extrasH, 160) + 16 > produceH
  const [asking, setAsking] = useState(false) // "continue anyway?" question

  // lock or unlock one veggie
  function toggleLock(id: string) {
    setLocked(locked.includes(id) ? locked.filter((x) => x !== id) : [...locked, id])
  }

  // open the summary and scroll to it
  function openSummary() {
    setAsking(false)
    setShowSummary(true)
    window.scrollTo({ top: 0 })
  }

  // Continue: ask first when the messenger pad is empty or not all ticked
  function continueClicked() {
    if (!phone && (pad.total === 0 || pad.ticked < pad.total)) setAsking(true)
    else openSummary()
  }

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('') // tracking message after save
  const [code, setCode] = useState('')
  const [copied, setCopied] = useState(false)
  const [editingMsg, setEditingMsg] = useState(false) // the Edit checkbox of the saved message
  const [editedMsg, setEditedMsg] = useState<string | null>(null) // the message after the user changed it
  const [formKey, setFormKey] = useState(0) // changes to clear the paste pad

  // save the draft after every change (removed when the order is saved or empty)
  useEffect(() => {
    const empty =
      !sukiId && !padText && !isPahabol && locked.length === 0 && Object.keys(quantities).length === 0
    if (message || empty) {
      localStorage.removeItem(DRAFT_KEY)
      return
    }
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ cycleId: cycleId ?? draft.cycleId, sukiId, quantities, isPahabol, locked, padText, padDone })
    )
  }, [cycleId, draft.cycleId, sukiId, quantities, isPahabol, locked, padText, padDone, message])

  // once the data is loaded: a draft from an old cycle, or of a hidden customer, is dropped
  const checked = useRef(false)
  useEffect(() => {
    if (loading || !cycleId || checked.current) return
    checked.current = true
    if (draft.cycleId && draft.cycleId !== cycleId) {
      setSukiId(null)
      setQuantities({})
      setIsPahabol(false)
      setLocked([])
      setPadText('')
      setPadDone([])
    } else if (sukiId && !customers.some((c) => c.id === sukiId)) {
      setSukiId(null)
    }
  }, [loading, cycleId, draft.cycleId, sukiId, customers])


  // change the amount of one price
  function changeQty(variantId: string, qty: number) {
    setQuantities({ ...quantities, [variantId]: qty })
  }

  // lines of the order (only amounts above 0). A per-piece line has no price until it is weighed.
  const lines = veggies.flatMap((v) =>
    addedLines(v, quantities).map((l) => {
      const byPiece = l.mode === 'piece'
      return {
        key: l.key,
        variantId: l.variant.id,
        byPiece,
        name: v.name,
        quality: titleCase(l.variant.quality),
        size: titleCase(l.variant.size),
        label: titleCase(l.variant.size) + ' ' + titleCase(l.variant.quality),
        unit: l.mode, // "1 kg", "1 pack", "piece"...
        qty: quantities[l.key],
        price: l.variant.price,
        total: byPiece ? 0 : quantities[l.key] * l.variant.price,
      }
    })
  )
  const total = lines.reduce((sum, l) => sum + l.total, 0)
  const hasPieces = lines.some((l) => l.byPiece)
  // the words for a price: a per-piece line is priced after weighing
  const priceText = (l: (typeof lines)[number]) => (l.byPiece ? 'after weighing' : money(l.total))
  const customer = customers.find((c) => c.id === sukiId)

  // save the order
  async function saveOrder() {
    if (!supabase || !cycleId || !sukiId) return
    setSaving(true)
    setError('')

    // 1. order header (the database makes the tracking code)
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({ cycle_id: cycleId, suki_id: sukiId, is_pahabol: isPahabol })
      .select('id, code')
      .single()
    if (orderError) {
      setError(orderError.message)
      setSaving(false)
      return
    }

    // 2. order lines (price is copied now, so old bills never change)
    const { error: itemsError } = await supabase.from('order_items').insert(
      lines.map((l) => ({
        order_id: order.id,
        variant_id: l.variantId,
        ordered_qty: l.qty,
        unit_price: l.price,
        by_piece: l.byPiece,
      }))
    )
    if (itemsError) {
      await supabase.from('orders').delete().eq('id', order.id) // undo the header
      setError(itemsError.message)
      setSaving(false)
      return
    }

    // 3. message to paste back in Messenger
    const itemText = lines
      .map((l) =>
        l.byPiece
          ? `- ${l.name} (${l.label}): ${l.qty} piece = price after weighing (${money(l.price)} per kg)`
          : `- ${l.name} (${l.label}): ${qtyText(l.qty, l.unit)} = ${money(l.total)}`
      )
      .join('\n')
    setMessage(
      `Hi ${customer?.full_name}! Your order is confirmed.\n\n${itemText}\n\n` +
        `Total: ${money(total)}${hasPieces ? ' (not counting the per-piece items)' : ''}\n` +
        `(Final amount may change after weighing.)\n\n` +
        `Order code: ${order.code}\n` +
        `Track your order: ${trackLink(order.code)}\n\n` +
        `Salamat po!`
    )
    setCode(order.code)
    setSaving(false)

    // other pages now have old data, so they reload next time
    queryClient.invalidateQueries()
  }

  // copy the tracking message
  async function copyMessage() {
    await navigator.clipboard.writeText(editedMsg ?? message)
    setCopied(true)
  }

  // clear everything for the next order
  function newOrder() {
    setSukiId(null)
    setQuantities({})
    setIsPahabol(false)
    setShowSummary(false)
    setLocked([])
    setPadText('')
    setPadDone([])
    setMessage('')
    setCode('')
    setCopied(false)
    setEditingMsg(false)
    setEditedMsg(null)
    setFormKey(formKey + 1)
  }

  // a new suki was added in step 1
  function customerAdded(c: Suki) {
    queryClient.setQueryData<Suki[]>(['customers'], (old) => [...(old ?? []), c])
    queryClient.invalidateQueries()
    setSukiId(c.id)
  }

  // locked veggies card + Continue button (at the side, or under both cards)
  function continueBlock(where: 'side' | 'bottom') {
    return (
      <div ref={extrasRef} data-where={where} className={'continue-block ' + where}>
        {where === 'bottom' ? (
          // under both cards: the button is inside the locked card, bottom right
          <LockedVeggies
            veggies={veggies}
            quantities={quantities}
            locked={locked}
            footer={
              <Button className="continue-btn" disabled={locked.length === 0} onClick={continueClicked}>
                Continue to Order Summary
              </Button>
            }
          />
        ) : (
          <>
            <LockedVeggies veggies={veggies} quantities={quantities} locked={locked} />
            <div>
              <Button className="continue-btn" disabled={locked.length === 0} onClick={continueClicked}>
                Continue to Order Summary
              </Button>
              {locked.length === 0 && <p className="hint">Lock at least one veggie to continue.</p>}
            </div>
          </>
        )}
        <ConfirmModal
          open={asking}
          title="Continue anyway?"
          confirmLabel="Yes, continue"
          onCancel={() => setAsking(false)}
          onConfirm={openSummary}
        >
          {pad.total === 0 ? (
            <p>There is no Messenger message in the paste pad.</p>
          ) : (
            <p>
              Only <strong>{pad.ticked}</strong> of <strong>{pad.total}</strong> lines of the Messenger
              message are ticked.
            </p>
          )}
          <p className="hint">Check that every veggie the customer asked for is in the order.</p>
        </ConfirmModal>
      </div>
    )
  }

  if (loading) return <PageSkeleton kind="picker" title />

  const loadError = cycleQuery.error ?? customersQuery.error ?? veggiesQuery.error
  if (loadError) return <p>{loadError.message}</p>

  // no open cycle yet
  if (!cycleId) return <NoCycle title="+ New Order" />

  // order saved
  if (message) {
    return (
      <Card className="saved-card">
        <h1>Order Saved</h1>
        {/* order code on the left, Edit checkbox on the right */}
        <div className="saved-head">
          <h2>{code}</h2>
          <label>
            <input
              type="checkbox"
              checked={editingMsg}
              onChange={(e) => setEditingMsg(e.target.checked)}
            />
            Edit
          </label>
        </div>
        <textarea
          rows={12}
          readOnly={!editingMsg}
          className={editingMsg ? '' : 'locked-text'}
          value={editedMsg ?? message}
          onChange={(e) => {
            setEditedMsg(e.target.value)
            setCopied(false)
          }}
        />
        <div className="modal-actions">
          <Button onClick={copyMessage}>
            {copied ? 'Copied!' : 'Copy Tracking Message'}
          </Button>
          <Button variant="danger" onClick={newOrder}>
            New Order
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <div>
      {/* hidden (not removed) in the summary, so nothing typed is lost */}
      <div hidden={showSummary}>
        <CustomerPicker
          customers={customers}
          selectedId={sukiId}
          onSelect={setSukiId}
          onAdded={customerAdded}
        />
      </div>

      {/* step 1 only until a customer is selected */}
      {!sukiId && <p className="hint">Select a customer to start the order.</p>}

      {/* step 2: after a customer is selected, the messenger pad and the produce card appear */}
      {sukiId && (
        <>
      <div className="split split-70-30" hidden={showSummary}>
        <div ref={produceRef}>
          <ProduceEncoder
            veggies={veggies}
            quantities={quantities}
            onChange={changeQty}
            locked={locked}
            onToggleLock={toggleLock}
          />
        </div>
        <div>
          {!phone && (
            <PastePad
              text={padText}
              done={padDone}
              onChange={(text, done) => {
                setPadText(text)
                setPadDone(done)
              }}
              height={padFull ? produceH : null}
              onNeed={onPadNeed}
            />
          )}
          {!padFull && continueBlock('side')}
        </div>
      </div>

      {/* the pad is as tall as the produce card: the Continue block moves under both */}
      <div hidden={showSummary}>{padFull && continueBlock('bottom')}</div>

      {/* order summary: opens after Continue */}
      {showSummary && (
      <Card id="order-summary" className="order-summary">
        {/* title on the left, Pahabol on the right */}
        <div className="summary-head">
          <h2>Order Summary</h2>
          <label>
            <input
              type="checkbox"
              checked={isPahabol}
              onChange={(e) => setIsPahabol(e.target.checked)}
            />
            Pahabol <span className="only-wide">(Late Order)</span>
          </label>
        </div>

        <p className="summary-customer">
          Suki Customer Name:{' '}
          <Badge kind="customer">
            {customer?.full_name}
            {customer?.messenger_name && ' (' + customer.messenger_name + ')'}
          </Badge>
        </p>

        {phone ? (
          // phone: one small card per veggie
          <div className="compact-list">
            {lines.map((l) => (
              <CompactCard
                key={l.key}
                className="summary-card"
                title={l.name}
                aside={<strong>{priceText(l)}</strong>}
              >
                <span>{qtyText(l.qty, l.unit)}</span>
                <span>
                  {l.quality} | {l.size}
                </span>
              </CompactCard>
            ))}
          </div>
        ) : (
        // one row per veggie in columns: (circle) qty - unit name variant size = price
          <div className="summary-lines">
            {lines.map((l) => (
              <div className="summary-line" key={l.key}>
                <span className="col-dot">
                  <Icon name="circle" size={14} />
                </span>
                <span className="col-qty">{unitSuffix(l.unit) === 'kg' ? fractionQty(l.qty) : l.qty}</span>
                <span className="col-sep">-</span>
                <span className="col-unit">{unitSuffix(l.unit)}</span>
                <strong className="col-veggie">{l.name}</strong>
                <span className="col-variant">{l.quality}</span>
                <span className="col-size">{l.size}</span>
                <span className="col-sep">=</span>
                <span className="col-price">{priceText(l)}</span>
              </div>
            ))}
          </div>
        )}
        {lines.length === 0 && <p>No items yet.</p>}
        {error && <p>{error}</p>}

        {/* total on the left, buttons on the right */}
        <div className="summary-foot">
          <div className="summary-total">
            Total: {money(total)}
            {hasPieces && <small className="hint">Per-piece items are priced after weighing.</small>}
          </div>
          <div className="modal-actions">
            <Button variant="danger" onClick={() => setShowSummary(false)}>
              {phone ? 'Back' : 'Back to Selecting Veggies'}
            </Button>
            <Button onClick={saveOrder} disabled={saving || !sukiId || lines.length === 0}>
              {saving ? 'Saving...' : 'Submit Order'}
            </Button>
          </div>
        </div>
      </Card>
      )}
        </>
      )}
    </div>
  )
}
