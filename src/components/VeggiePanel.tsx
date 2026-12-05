import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useVariants } from '../lib/queries'
import type { Vegetable } from '../types'

type Props = {
  veggie: Vegetable
  onClose: () => void
}

// settings of one veggie: shelf life + prices
export default function VeggiePanel({ veggie, onClose }: Props) {
  const queryClient = useQueryClient()
  const variantsQuery = useVariants(veggie.id)
  const variants = variantsQuery.data ?? []

  const [shelfLife, setShelfLife] = useState(veggie.shelf_life_days)
  const [showHiddenPrices, setShowHiddenPrices] = useState(false)
  const [error, setError] = useState('')

  // new variant form
  const [size, setSize] = useState('')
  const [quality, setQuality] = useState('')
  const [unit, setUnit] = useState('1 kg')
  const [price, setPrice] = useState('')

  // reload all saved lists after a change
  function refresh() {
    return queryClient.invalidateQueries()
  }

  // change shelf life with + / - buttons
  async function changeShelfLife(change: number) {
    if (!supabase) return
    const days = Math.max(1, shelfLife + change)
    setShelfLife(days)
    await supabase.from('vegetables').update({ shelf_life_days: days }).eq('id', veggie.id)
    refresh()
  }

  // add a variant (size + quality + unit + price)
  async function addVariant() {
    if (!supabase) return
    if (!(Number(price) >= 0) || price === '') {
      setError('Enter a price.')
      return
    }
    setError('')
    const { error } = await supabase.from('variants').insert({
      vegetable_id: veggie.id,
      size: size || null,
      quality: quality || null,
      unit,
      price: Number(price),
    })
    if (error) {
      setError(error.message)
      return
    }
    setPrice('')
    refresh()
  }

  // save new price of a variant
  async function savePrice(id: string, value: string) {
    if (!supabase || value === '' || Number(value) < 0) return
    await supabase.from('variants').update({ price: Number(value) }).eq('id', id)
    refresh()
  }

  // remove a variant (hidden, old orders keep their price)
  async function removeVariant(id: string) {
    if (!supabase) return
    await supabase.from('variants').update({ active: false }).eq('id', id)
    refresh()
  }

  // bring a hidden price back
  async function restoreVariant(id: string) {
    if (!supabase) return
    await supabase.from('variants').update({ active: true }).eq('id', id)
    refresh()
  }

  // bring the veggie back
  async function restoreVeggie() {
    if (!supabase) return
    await supabase.from('vegetables').update({ active: true }).eq('id', veggie.id)
    refresh()
  }

  // hide the whole veggie
  async function hideVeggie() {
    if (!supabase) return
    if (!confirm('Hide ' + veggie.name + '? Old orders are kept.')) return
    await supabase.from('vegetables').update({ active: false }).eq('id', veggie.id)
    refresh()
    onClose()
  }

  // hidden prices only show when the checkbox is ticked
  const shownVariants = variants.filter((v) => v.active || showHiddenPrices)
  const message = error || variantsQuery.error?.message

  return (
    <div className="box">
      <h2>{veggie.name}</h2>
      {!veggie.active && <p>This veggie is hidden.</p>}
      {message && <p>{message}</p>}

      {/* shelf life */}
      <div className="box">
        <h3>Average days before expiration</h3>
        <button onClick={() => changeShelfLife(-1)}>-</button>
        <strong> {shelfLife} days </strong>
        <button onClick={() => changeShelfLife(1)}>+</button>
      </div>

      {/* prices */}
      <div className="box">
        <h3>Prices</h3>
        <label>
          <input
            type="checkbox"
            checked={showHiddenPrices}
            onChange={(e) => setShowHiddenPrices(e.target.checked)}
          />
          Show hidden prices
        </label>
        <table>
          <thead>
            <tr>
              <th>Size</th>
              <th>Quality</th>
              <th>Unit</th>
              <th>Price (₱)</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {shownVariants.map((v) => (
              <tr key={v.id} className={v.active ? '' : 'hidden-item'}>
                <td>{v.size ?? 'Any'}</td>
                <td>{v.quality ?? 'Any'}</td>
                <td>{v.unit}</td>
                <td>
                  <input
                    type="number"
                    min="0"
                    defaultValue={v.price}
                    disabled={!v.active}
                    onBlur={(e) => savePrice(v.id, e.target.value)}
                  />
                </td>
                <td>
                  {v.active ? (
                    <button onClick={() => removeVariant(v.id)}>Remove</button>
                  ) : (
                    <button onClick={() => restoreVariant(v.id)}>Restore</button>
                  )}
                </td>
              </tr>
            ))}
            {shownVariants.length === 0 && (
              <tr>
                <td colSpan={5}>No prices yet.</td>
              </tr>
            )}
          </tbody>
        </table>

        {/* add price form */}
        <h3>Add a price</h3>
        <select value={size} onChange={(e) => setSize(e.target.value)}>
          <option value="">Any size</option>
          <option value="small">Small</option>
          <option value="medium">Medium</option>
          <option value="large">Large</option>
        </select>
        <select value={quality} onChange={(e) => setQuality(e.target.value)}>
          <option value="">Any quality</option>
          <option value="young">Young</option>
          <option value="regular">Regular</option>
          <option value="mature">Mature / Old</option>
        </select>
        <select value={unit} onChange={(e) => setUnit(e.target.value)}>
          <option value="1 kg">1 kg</option>
          <option value="0.5 kg">0.5 kg</option>
          <option value="1 bundle">1 bundle (tali)</option>
        </select>
        <input
          type="number"
          min="0"
          placeholder="Price"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
        <button onClick={addVariant}>Add</button>
      </div>

      {veggie.active ? (
        <button onClick={hideVeggie}>Hide this veggie</button>
      ) : (
        <button onClick={restoreVeggie}>Restore this veggie</button>
      )}
      <button onClick={onClose}>Close</button>
    </div>
  )
}
