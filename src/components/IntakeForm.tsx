import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { money, variantLabel } from '../lib/format'
import NumberInput from './ui/NumberInput'
import type { VegetableWithVariants } from '../types'

type Props = {
  cycleId: string
  veggies: VegetableWithVariants[]
  sources: string[]
  onSaved: () => void
}

// form to log what a farmer harvested
export default function IntakeForm({ cycleId, veggies, sources, onSaved }: Props) {
  const [source, setSource] = useState('')
  const [variantId, setVariantId] = useState('')
  const [qty, setQty] = useState('')
  const [cost, setCost] = useState('')
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA')) // today
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // save one intake line
  async function save() {
    if (!supabase) return
    if (!source.trim()) return setError('Enter the source (farmer or supplier).')
    if (!variantId) return setError('Choose the veggie.')
    if (!(Number(qty) > 0)) return setError('Enter the harvested amount.')
    if (cost === '' || Number(cost) < 0) return setError('Enter the cost (0 if free).')

    setSaving(true)
    setError('')
    const { error } = await supabase.from('supplier_intake').insert({
      cycle_id: cycleId,
      source: source.trim(),
      variant_id: variantId,
      qty: Number(qty),
      cost: Number(cost),
      intake_date: date,
    })
    setSaving(false)

    if (error) {
      setError(error.message)
      return
    }
    // keep source and date so the next line from the same farmer is quick
    setQty('')
    setCost('')
    setVariantId('')
    onSaved()
  }

  return (
    <div className="box">
      <h2>Log Harvest</h2>

      <div>
        <label>Source</label>
        <br />
        <input
          list="source-list"
          placeholder="Type or pick a source"
          value={source}
          onChange={(e) => setSource(e.target.value)}
        />
        <datalist id="source-list">
          {sources.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </div>

      <div>
        <label>Veggie</label>
        <br />
        <select value={variantId} onChange={(e) => setVariantId(e.target.value)}>
          <option value="">Choose veggie</option>
          {veggies.map((v) => (
            <optgroup key={v.id} label={v.name}>
              {v.variants.map((x) => (
                <option key={x.id} value={x.id}>
                  {v.name} - {variantLabel(x.size, x.quality)} ({x.unit}, sells {money(x.price)})
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      <div>
        <label>Harvested amount (in units of the price)</label>
        <br />
        <NumberInput value={qty} onChange={setQty} placeholder="0" />
      </div>

      <div>
        <label>Total cost paid (₱)</label>
        <br />
        <input type="number" min="0" value={cost} onChange={(e) => setCost(e.target.value)} />
      </div>

      <div>
        <label>Intake date</label>
        <br />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      {error && <p>{error}</p>}
      <button onClick={save} disabled={saving}>
        {saving ? 'Saving...' : 'Save Harvest'}
      </button>
    </div>
  )
}
