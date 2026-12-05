import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { STATUS_LABELS } from '../lib/status'
import { money, variantLabel } from '../lib/format'
import { orderTotal } from '../lib/orders'
import type { OrderFull } from '../types'

type Props = {
  order: OrderFull
  onStatus: (id: string, status: string) => void
  onChanged: () => void
}

// one order box: lines, total, progress, packed weights
export default function OrderCard({ order, onStatus, onChanged }: Props) {
  const [editing, setEditing] = useState(false)
  const [weights, setWeights] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // open the weight form, start with the saved weights
  function startEditing() {
    const start: Record<string, string> = {}
    order.order_items.forEach((i) => {
      start[i.id] = i.packed_qty === null ? '' : String(i.packed_qty)
    })
    setWeights(start)
    setError('')
    setEditing(true)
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
    setEditing(false)
    onChanged()
  }

  return (
    <div className="box">
      <h3>
        {order.code} - {order.suki?.full_name} {order.is_pahabol && '(Pahabol)'}
      </h3>

      {order.order_items.map((i) => (
        <div key={i.id}>
          {i.variants.vegetables.name} ({variantLabel(i.variants.size, i.variants.quality)}):{' '}
          {editing ? (
            <span>
              ordered {i.ordered_qty}, packed{' '}
              <input
                type="number"
                min="0"
                step="0.1"
                placeholder={String(i.ordered_qty)}
                value={weights[i.id] ?? ''}
                onChange={(e) => setWeights({ ...weights, [i.id]: e.target.value })}
              />{' '}
              x {i.variants.unit}
            </span>
          ) : (
            <span>
              {i.packed_qty ?? i.ordered_qty} x {i.variants.unit}
              {i.packed_qty !== null && ' (packed, ordered ' + i.ordered_qty + ')'}
            </span>
          )}
        </div>
      ))}

      <strong>Total: {money(orderTotal(order))}</strong>

      <div>
        <label>Progress: </label>
        <select value={order.status} onChange={(e) => onStatus(order.id, e.target.value)}>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* packed weights */}
      <div>
        {editing ? (
          <div>
            <button onClick={saveWeights} disabled={saving}>
              {saving ? 'Saving...' : 'Save Weights'}
            </button>
            <button onClick={() => setEditing(false)}>Cancel</button>
          </div>
        ) : (
          <button onClick={startEditing}>Enter Packed Weights</button>
        )}
        {error && <p>{error}</p>}
      </div>
    </div>
  )
}
