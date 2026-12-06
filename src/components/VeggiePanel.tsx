import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useVariants } from '../lib/queries'
import type { Vegetable } from '../types'
import { titleCase } from '../lib/format'
import Button from './ui/Button'
import EmptyState from './ui/EmptyState'
import Pagination from './ui/Pagination'
import MoneyInput from './ui/MoneyInput'
import NumberInput from './ui/NumberInput'

type Props = {
  veggie: Vegetable
  onClose: () => void
}

// prices on one page
const PRICES_PER_PAGE = 5

// the price of one row: type it, it is saved when you leave the box
function PriceCell({ price, disabled, onSave }: { price: number; disabled: boolean; onSave: (value: string) => void }) {
  const [value, setValue] = useState(String(price))
  return <MoneyInput value={value} disabled={disabled} onChange={setValue} onBlur={() => onSave(value)} />
}

// settings of one veggie: shelf life + prices
export default function VeggiePanel({ veggie, onClose }: Props) {
  const queryClient = useQueryClient()
  const variantsQuery = useVariants(veggie.id)
  const variants = variantsQuery.data ?? []

  const [shelfLife, setShelfLife] = useState(veggie.shelf_life_days)
  const [daysText, setDaysText] = useState(String(veggie.shelf_life_days)) // what is typed in the days box
  const [showHiddenPrices, setShowHiddenPrices] = useState(false)
  const [sizeFilter, setSizeFilter] = useState('') // '' = all, 'any' = prices with no size
  const [qualityFilter, setQualityFilter] = useState('')
  const [page, setPage] = useState(0)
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

  // save the shelf life (whole days, at least 1)
  async function saveShelfLife(value: number) {
    if (!supabase) return
    const days = Math.max(1, Math.round(value) || 1)
    const changed = days !== shelfLife
    setShelfLife(days)
    setDaysText(String(days))
    if (!changed) return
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
  const visible = variants.filter((v) => v.active || showHiddenPrices)
  // filters by size and quality, then 10 prices per page
  const shownVariants = visible.filter(
    (v) =>
      (!sizeFilter || (v.size ?? 'any') === sizeFilter) &&
      (!qualityFilter || (v.quality ?? 'any') === qualityFilter)
  )
  const pageCount = Math.ceil(shownVariants.length / PRICES_PER_PAGE)
  const current = Math.min(page, Math.max(pageCount - 1, 0))
  const onPage = shownVariants.slice(current * PRICES_PER_PAGE, current * PRICES_PER_PAGE + PRICES_PER_PAGE)
  const sizeOptions = [...new Set(visible.map((v) => v.size ?? 'any'))]
  const qualityOptions = [...new Set(visible.map((v) => v.quality ?? 'any'))]
  const message = error || variantsQuery.error?.message

  return (
    <div className="box">
      {/* veggie name on the left, hide / restore on the right */}
      <div className="saved-head">
        <h2>{veggie.name}</h2>
        {veggie.active ? (
          <Button variant="danger" onClick={hideVeggie}>
            Hide This Veggie
          </Button>
        ) : (
          <Button onClick={restoreVeggie}>Restore This Veggie</Button>
        )}
      </div>
      {!veggie.active && <p>This veggie is hidden.</p>}
      {message && <p>{message}</p>}

      <div className="split veggie-columns">
      {/* left: prices */}
      <div className="box">
        <h3 className="prices-head">Prices</h3>

        {/* filters */}
        <div className="log-filters">
          <select
            value={sizeFilter}
            onChange={(e) => {
              setSizeFilter(e.target.value)
              setPage(0)
            }}
          >
            <option value="">All Sizes</option>
            {sizeOptions.map((x) => (
              <option key={x} value={x}>
                {x === 'any' ? 'Any' : titleCase(x)}
              </option>
            ))}
          </select>
          <select
            value={qualityFilter}
            onChange={(e) => {
              setQualityFilter(e.target.value)
              setPage(0)
            }}
          >
            <option value="">All Qualities</option>
            {qualityOptions.map((x) => (
              <option key={x} value={x}>
                {x === 'any' ? 'Any' : titleCase(x)}
              </option>
            ))}
          </select>
          <Button
            variant="danger"
            disabled={!sizeFilter && !qualityFilter}
            onClick={() => {
              setSizeFilter('')
              setQualityFilter('')
              setPage(0)
            }}
          >
            Clear
          </Button>
          {/* removed prices option, at the right end of the filters */}
          <label className="removed-option">
            <input
              type="checkbox"
              checked={showHiddenPrices}
              onChange={(e) => setShowHiddenPrices(e.target.checked)}
            />
            Show Removed Prices
          </label>
        </div>

        <table>
          <thead>
            <tr>
              <th>Size</th>
              <th>Quality</th>
              <th>Unit</th>
              <th>Price</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {onPage.map((v) => (
              <tr key={v.id} className={v.active ? '' : 'hidden-item'}>
                <td>{v.size ? titleCase(v.size) : 'Any'}</td>
                <td>{v.quality ? titleCase(v.quality) : 'Any'}</td>
                <td>{v.unit}</td>
                <td>
                  <PriceCell
                    key={v.id + ':' + v.price}
                    price={v.price}
                    disabled={!v.active}
                    onSave={(value) => savePrice(v.id, value)}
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
            {visible.length === 0 && (
              <tr>
                <td colSpan={5}>No prices yet.</td>
              </tr>
            )}
          </tbody>
        </table>
        {visible.length > 0 && shownVariants.length === 0 && (
          <EmptyState compact icon="search-x" title="No Prices Found">
            Try a different size or quality.
          </EmptyState>
        )}
        <Pagination page={current} pageCount={pageCount} onPage={setPage} summary={shownVariants.length + ' Prices'} />
      </div>

      {/* right: days before expiration, and add a price */}
      <div>
        {/* shelf life */}
        <div className="box">
          <h3 className="days-title">Average Days Before Expiration</h3>
          {/* days, quick amounts and Save Changes in one row */}
          <div className="days-row">
            <NumberInput
              aria-label="Days before expiration"
              suffix="days"
              decimals={0}
              max={365}
              value={daysText}
              onChange={setDaysText}
            />
            {/* quick amounts: each click adds days to the box */}
            <div className="qty-presets days-presets">
              {[1, 2, 5, 10].map((n) => (
                <Button
                  key={n}
                  variant="outline"
                  onClick={() => setDaysText(String(Math.min(365, (Number(daysText) || 0) + n)))}
                >
                  {n}
                </Button>
              ))}
            </div>
            <Button
              className="days-save"
              disabled={(Math.max(1, Math.round(Number(daysText)) || 1)) === shelfLife}
              onClick={() => saveShelfLife(Number(daysText))}
            >
              Save Changes
            </Button>
          </div>
        </div>
        <div className="box">
          {/* add price form */}
          <h3>Add a price</h3>
          {/* line 1: size and quality */}
          <div className="add-price-row">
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
          </div>
          {/* line 2: per (unit) under size, price and Add under quality */}
          <div className="add-price-row">
            <select value={unit} onChange={(e) => setUnit(e.target.value)} aria-label="Per">
              <option value="1 kg">Per 1 kg</option>
              <option value="0.5 kg">Per 0.5 kg</option>
              <option value="1 bundle">Per 1 bundle (tali)</option>
            </select>
            {/* the price and Add share the right column, so its edges match the quality box */}
            <div className="add-price-end">
              <MoneyInput placeholder="Price" value={price} onChange={setPrice} />
              <button onClick={addVariant}>Add</button>
            </div>
          </div>
          </div>
      </div>
      </div>
    </div>
  )
}
