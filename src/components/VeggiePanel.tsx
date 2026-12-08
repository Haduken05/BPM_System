import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useVariants } from '../lib/queries'
import type { Vegetable } from '../types'
import { useIsPhone } from '../lib/useIsPhone'
import { veggieIcon } from '../lib/veggieIcon'
import { money, titleCase, variantLabel } from '../lib/format'
import Button from './ui/Button'
import ConfirmModal from './ui/ConfirmModal'
import Icon from './ui/Icon'
import EmptyState from './ui/EmptyState'
import CompactCard from './ui/CompactCard'
import IconButton from './ui/IconButton'
import Tooltip from './ui/Tooltip'
import Pagination from './ui/Pagination'
import MoneyInput from './ui/MoneyInput'
import NumberInput from './ui/NumberInput'

type Props = {
  veggie: Vegetable
  onClose: () => void
}

// prices on one page
const PRICES_PER_PAGE = 5

// the price of one row: type it, then press Enter or leave the box, and it asks before saving
function PriceCell({
  price,
  disabled,
  suffix,
  veggie,
  detail,
  onSave,
}: {
  price: number
  disabled: boolean
  suffix?: string
  veggie: string // which price this is, for the question
  detail: string // size, quality and unit
  onSave: (value: number) => Promise<boolean> // false = it was not saved
}) {
  const [value, setValue] = useState(String(price))
  const [asking, setAsking] = useState(false)

  // put the old price back
  function undo() {
    setValue(String(price))
    setAsking(false)
  }

  // only ask when the price really changed
  function leave() {
    if (value === '' || Number(value) === Number(price)) undo()
    else setAsking(true)
  }

  async function save() {
    setAsking(false)
    const saved = await onSave(Number(value))
    if (!saved) undo()
  }

  return (
    <>
      <MoneyInput
        value={value}
        disabled={disabled}
        suffix={suffix}
        onChange={setValue}
        onBlur={leave}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <ConfirmModal
        open={asking}
        title="Save this new price?"
        confirmLabel="Yes, save"
        onCancel={undo}
        onConfirm={save}
      >
        <p className="hint">Old orders keep their price.</p>
        {/* the line that says which veggie and price this is */}
        <p>
          {veggie}: {detail}
        </p>
        <div className="price-change">
          <s>{money(Number(price))}</s>
          <Icon name="arrow-right" size={28} />
          <strong>{money(Number(value))}</strong>
        </div>
      </ConfirmModal>
    </>
  )
}

// settings of one veggie: shelf life + prices
export default function VeggiePanel({ veggie, onClose }: Props) {
  const queryClient = useQueryClient()
  const phone = useIsPhone()
  const variantsQuery = useVariants(veggie.id)
  const variants = variantsQuery.data ?? []

  const [shelfLife, setShelfLife] = useState(veggie.shelf_life_days)
  const [daysText, setDaysText] = useState(String(veggie.shelf_life_days)) // what is typed in the days box
  const [showHiddenPrices, setShowHiddenPrices] = useState(false)
  const [sizeFilter, setSizeFilter] = useState('') // '' = all, 'any' = prices with no size
  const [qualityFilter, setQualityFilter] = useState('')
  const [page, setPage] = useState(0)
  const [error, setError] = useState('')
  const [hidingVeggie, setHidingVeggie] = useState(false) // the confirmations
  const [removing, setRemoving] = useState<string | null>(null)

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
  async function savePrice(id: string, value: number) {
    if (!supabase || value < 0) return false
    setError('')
    const { error } = await supabase.from('variants').update({ price: value }).eq('id', id)
    if (error) {
      setError('Could not save the price. ' + error.message)
      return false
    }
    refresh()
    return true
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

  // the price box and Remove / Restore button, used by the table and the phone cards
  const priceBox = (v: (typeof variants)[number]) => (
    <PriceCell
      key={v.id + ':' + v.price}
      price={v.price}
      disabled={!v.active}
      suffix={phone ? 'per ' + v.unit : undefined} // the table has its own Unit column
      veggie={veggie.name}
      detail={variantLabel(v.size, v.quality) + ', per ' + v.unit}
      onSave={(value) => savePrice(v.id, value)}
    />
  )
  const priceButton = (v: (typeof variants)[number]) =>
    v.active ? (
      <button onClick={() => setRemoving(v.id)}>Remove</button>
    ) : (
      <button onClick={() => restoreVariant(v.id)}>Restore</button>
    )

  // the price that is asked about
  const target = variants.find((v) => v.id === removing)

  return (
    <div className="box">
      <ConfirmModal
        open={hidingVeggie}
        title="Hide this veggie?"
        confirmLabel="Yes, hide"
        requireCode
        onCancel={() => setHidingVeggie(false)}
        onConfirm={() => {
          setHidingVeggie(false)
          hideVeggie()
        }}
      >
        <p>
          Hide <strong>{veggie.name}</strong>? Old orders are kept, and you can restore it later.
        </p>
      </ConfirmModal>

      <ConfirmModal
        open={!!removing}
        title="Remove this price?"
        confirmLabel="Yes, remove"
        requireCode
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) removeVariant(removing)
          setRemoving(null)
        }}
      >
        {target && (
          <p>
            Remove <strong>{variantLabel(target.size, target.quality)}</strong> ({money(Number(target.price))} per{' '}
            {target.unit}) of {veggie.name}? Old orders keep their price, and you can restore it later.
          </p>
        )}
      </ConfirmModal>

      {/* veggie name on the left, hide / restore on the right */}
      <div className="saved-head">
        <h2>{veggie.name}</h2>
        {veggie.active ? (
          <Button variant="danger" onClick={() => setHidingVeggie(true)}>
            Hide This Veggie
          </Button>
        ) : (
          <Button onClick={restoreVeggie}>Restore This Veggie</Button>
        )}
      </div>
      {!veggie.active && <p>This veggie is hidden.</p>}
      {message && <p>{message}</p>}

      <div className="split veggie-columns">
      {/* left: prices (2nd on a phone) */}
      <div className="box part-prices">
        {/* "Prices"; on a phone the eye on the right shows or hides the removed prices */}
        <div className="prices-title">
          <h3 className="prices-head">Prices</h3>
          {phone && (
            <Tooltip
              onButton
              content={<div className="tip-title">{showHiddenPrices ? 'Hide Removed Prices' : 'Show Removed Prices'}</div>}
            >
              <IconButton
                icon={showHiddenPrices ? 'eye' : 'eye-off'} // slash = the removed prices are not showing
                label="Show removed prices"
                title={undefined} // our own tooltip, not the browser's
                aria-pressed={showHiddenPrices}
                onClick={() => setShowHiddenPrices(!showHiddenPrices)}
              />
            </Tooltip>
          )}
        </div>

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
          {/* removed prices option, at the right end of the filters (wide screens) */}
          {!phone && (
            <label className="removed-option">
              <input
                type="checkbox"
                checked={showHiddenPrices}
                onChange={(e) => setShowHiddenPrices(e.target.checked)}
              />
              Show Removed Prices
            </label>
          )}
        </div>

        {phone ? (
          // phone: one small card per price
          <div className="price-cards">
            {onPage.map((v) => (
              <CompactCard
                key={v.id}
                title={(v.size ? titleCase(v.size) : 'Any size') + ' - ' + (v.quality ? titleCase(v.quality) : 'Any quality')}
                className={v.active ? '' : 'hidden-item'}
              >
                {priceBox(v)}
                {priceButton(v)}
              </CompactCard>
            ))}
          </div>
        ) : visible.length === 0 ? null : (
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
                  <td>{priceBox(v)}</td>
                  <td>{priceButton(v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {/* nothing yet (phone and wide screen) */}
        {!variantsQuery.isLoading && visible.length === 0 && (
          <EmptyState compact icon={veggieIcon(veggie.name)} title="No Prices Yet">
            Add one with the "Add a price" card.
          </EmptyState>
        )}
        {visible.length > 0 && shownVariants.length === 0 && (
          <EmptyState compact icon="search-x" title="No Prices Found">
            Try a different size or quality.
          </EmptyState>
        )}
        <Pagination
          page={current}
          pageCount={pageCount}
          onPage={setPage}
          total={shownVariants.length}
          showing={onPage.length}
          noun="Prices"
        />
      </div>

      {/* right: days before expiration, and add a price (1st and 3rd on a phone) */}
      <div className="part-side">
        {/* shelf life */}
        <div className="box part-days">
          <h3 className="days-title">Average Days Before Expiration</h3>
          {/* days, quick amounts and Save Changes in one row (3 lines on a phone) */}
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
              {(phone ? [1, 2, 5, 10, 20] : [1, 2, 5, 10]).map((n) => (
                <Button
                  key={n}
                  variant="outline"
                  onClick={() => setDaysText(String(Math.min(365, (Number(daysText) || 0) + n)))}
                >
                  {n}
                </Button>
              ))}
            </div>
            {/* phone: Clear empties the box (3rd line, beside Save Changes) */}
            {phone && (
              <Button variant="danger" className="days-clear" disabled={!daysText} onClick={() => setDaysText('')}>
                Clear
              </Button>
            )}
            <Button
              className="days-save"
              disabled={!daysText || Math.max(1, Math.round(Number(daysText)) || 1) === shelfLife}
              onClick={() => saveShelfLife(Number(daysText))}
            >
              Save Changes
            </Button>
          </div>
        </div>
        <div className="box part-add">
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
