import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useCustomers, useCycle, useVeggiesWithPrices } from '../lib/queries'
import type { Suki } from '../types'
import { money, variantLabel } from '../lib/format'
import CustomerPicker from '../components/CustomerPicker'
import PastePad from '../components/PastePad'
import ProduceEncoder from '../components/ProduceEncoder'
import NoCycle from '../components/NoCycle'

export default function NewOrder() {
  const queryClient = useQueryClient()

  // these 3 load at the same time
  const cycleQuery = useCycle()
  const customersQuery = useCustomers()
  const veggiesQuery = useVeggiesWithPrices()

  const cycleId = cycleQuery.data?.id ?? null
  const customers = (customersQuery.data ?? []).filter((c) => c.active)
  const veggies = veggiesQuery.data ?? []
  const loading = cycleQuery.isLoading || customersQuery.isLoading || veggiesQuery.isLoading

  const [sukiId, setSukiId] = useState<string | null>(null)
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [isPahabol, setIsPahabol] = useState(false)

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('') // tracking message after save
  const [code, setCode] = useState('')
  const [copied, setCopied] = useState(false)
  const [formKey, setFormKey] = useState(0) // changes to clear the paste pad

  // change the amount of one price
  function changeQty(variantId: string, qty: number) {
    setQuantities({ ...quantities, [variantId]: qty })
  }

  // lines of the order (only amounts above 0)
  const lines = veggies.flatMap((v) =>
    v.variants
      .filter((x) => (quantities[x.id] ?? 0) > 0)
      .map((x) => ({
        variantId: x.id,
        name: v.name,
        label: variantLabel(x.size, x.quality),
        unit: x.unit,
        qty: quantities[x.id],
        price: x.price,
        total: quantities[x.id] * x.price,
      }))
  )
  const total = lines.reduce((sum, l) => sum + l.total, 0)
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
      .map((l) => `- ${l.name} (${l.label}): ${l.qty} x ${l.unit} = ${money(l.total)}`)
      .join('\n')
    setMessage(
      `Hi ${customer?.full_name}! Your order is confirmed.\n\n${itemText}\n\n` +
        `Total: ${money(total)}\n` +
        `(Final amount may change after weighing.)\n\n` +
        `Order code: ${order.code}\n` +
        `Track your order: ${window.location.origin}/track?code=${order.code}\n\n` +
        `Salamat po!`
    )
    setCode(order.code)
    setSaving(false)

    // other pages now have old data, so they reload next time
    queryClient.invalidateQueries()
  }

  // copy the tracking message
  async function copyMessage() {
    await navigator.clipboard.writeText(message)
    setCopied(true)
  }

  // clear everything for the next order
  function newOrder() {
    setSukiId(null)
    setQuantities({})
    setIsPahabol(false)
    setMessage('')
    setCode('')
    setCopied(false)
    setFormKey(formKey + 1)
  }

  // a new suki was added in step 1
  function customerAdded(c: Suki) {
    queryClient.setQueryData<Suki[]>(['customers'], (old) => [...(old ?? []), c])
    queryClient.invalidateQueries()
    setSukiId(c.id)
  }

  if (loading) return <p>Loading...</p>

  const loadError = cycleQuery.error ?? customersQuery.error ?? veggiesQuery.error
  if (loadError) return <p>{loadError.message}</p>

  // no open cycle yet
  if (!cycleId) return <NoCycle title="+ New Order" />

  // order saved
  if (message) {
    return (
      <div className="box">
        <h1>Order Saved</h1>
        <h2>{code}</h2>
        <textarea rows={12} readOnly value={message} />
        <div>
          <button onClick={copyMessage}>{copied ? 'Copied!' : 'Copy Tracking Message'}</button>
          <button onClick={newOrder}>New Order</button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <h1>+ New Order</h1>

      <CustomerPicker
        customers={customers}
        selectedId={sukiId}
        onSelect={setSukiId}
        onAdded={customerAdded}
      />

      <div className="split">
        <div>
          <PastePad key={formKey} />
        </div>
        <div>
          <ProduceEncoder veggies={veggies} quantities={quantities} onChange={changeQty} />
        </div>
      </div>

      {/* order summary */}
      <div className="box">
        <h2>Order Summary</h2>
        {lines.map((l) => (
          <div key={l.variantId}>
            {l.name} ({l.label}) - {l.qty} x {l.unit} = {money(l.total)}
          </div>
        ))}
        {lines.length === 0 && <p>No items yet.</p>}
        <h3>Total: {money(total)}</h3>

        <label>
          <input
            type="checkbox"
            checked={isPahabol}
            onChange={(e) => setIsPahabol(e.target.checked)}
          />
          Pahabol (late order)
        </label>

        {error && <p>{error}</p>}
        <div>
          <button onClick={saveOrder} disabled={saving || !sukiId || lines.length === 0}>
            {saving ? 'Saving...' : 'Save Order'}
          </button>
        </div>
        {!sukiId && <p>Select a suki first.</p>}
      </div>
    </div>
  )
}
