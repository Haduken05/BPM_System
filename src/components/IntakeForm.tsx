import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { money, titleCase, unitName, variantLabel } from '../lib/format'
import { useIsPhone } from '../lib/useIsPhone'
import Button from './ui/Button'
import Card from './ui/Card'
import EmptyState from './ui/EmptyState'
import DatePicker from './ui/DatePicker'
import MoneyInput from './ui/MoneyInput'
import NumberInput from './ui/NumberInput'
import SlidePages from './ui/SlidePages'
import VeggieTile from './VeggieTile'
import type { VegetableWithVariants } from '../types'

type Props = {
  cycleId: string
  veggies: VegetableWithVariants[]
  sources: string[]
  onSaved: () => void
}

// veggie cards on one page (wide: 3 x 3, the 9th card is Unselect. Phone: 3 x 2)
const VEGGIES_PER_PAGE = 8
const VEGGIES_PER_PHONE_PAGE = 6

// form to log what a farmer harvested
export default function IntakeForm({ cycleId, veggies, sources, onSaved }: Props) {
  const phone = useIsPhone()
  const [source, setSource] = useState('')
  const [variantId, setVariantId] = useState('')
  const [veggieId, setVeggieId] = useState('') // the chosen veggie card
  const [search, setSearch] = useState('') // search in the veggie cards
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
    setVeggieId('')
    onSaved()
  }

  // the veggie that is chosen (its card is highlighted)
  const chosen = veggies.find((v) => v.id === veggieId)
  const variant = chosen?.variants.find((x) => x.id === variantId)
  const text = search.trim().toLowerCase()
  const shown = veggies.filter((v) => !text || v.name.toLowerCase().includes(text))

  // the veggies in pages (an empty search still has one page)
  const perPage = phone ? VEGGIES_PER_PHONE_PAGE : VEGGIES_PER_PAGE
  const pageCount = Math.max(Math.ceil(shown.length / perPage), 1)
  const pages = Array.from({ length: pageCount }, (_, n) => shown.slice(n * perPage, (n + 1) * perPage))

  // a veggie with several sizes and qualities shows its prices and hides the other veggies
  const picking = !!chosen && chosen.variants.length > 1

  // clear the chosen veggie and its size
  function unselect() {
    setVeggieId('')
    setVariantId('')
  }

  // choose a veggie card (a veggie with one price is chosen completely)
  function chooseVeggie(v: VegetableWithVariants) {
    setVeggieId(v.id)
    setVariantId(v.variants.length === 1 ? v.variants[0].id : '')
  }

  // the size and quality buttons of the chosen veggie
  const variantList = chosen && (
    <div className="harvest-variants">
      <div className="hint">Size and quality of {chosen.name}:</div>
      <div className="harvest-variant-buttons">
        {chosen.variants.map((x) => (
          <Button
            key={x.id}
            variant={x.id === variantId ? 'primary' : 'outline'}
            className="variant-btn"
            onClick={() => setVariantId(x.id)}
          >
            {titleCase(x.size)} - {titleCase(x.quality)} : {money(x.price)} - per{' '}
            {/^\d/.test(x.unit) ? x.unit : '1' + x.unit}
          </Button>
        ))}
      </div>
    </div>
  )

  return (
    <Card>
      <h2>Log Harvest</h2>

      <div className="harvest-sides">
        {/* left side: source, amount, cost, date */}
        <div className="harvest-left">
          <div>
            <label>Source</label>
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

          {/* row 2: harvested amount, on its own row */}
          <div>
            <label>Harvest Amount</label>
            <NumberInput
              value={qty}
              onChange={setQty}
              placeholder="0"
              suffix={variant ? unitName(variant.unit) : 'kg'}
            />
          </div>

          {/* row 3: total cost paid, on its own row */}
          <div>
            <label>Total Cost Paid</label>
            <MoneyInput value={cost} onChange={setCost} placeholder="0.00" />
          </div>

          {/* row 4: intake date and the save button */}
          <div className="harvest-row">
            <div>
              <label>Intake Date</label>
              <DatePicker value={date} onChange={setDate} />
            </div>
            <div className="harvest-save">
              <Button onClick={save} disabled={saving}>
                {saving ? 'Saving...' : 'Save Harvest'}
              </Button>
            </div>
          </div>

          {/* what is chosen */}
          {chosen && variant && (
            <p className="hint">
              Chosen: <strong>{chosen.name}</strong> - {variantLabel(variant.size, variant.quality)}
            </p>
          )}

          {error && <p>{error}</p>}
        </div>

        {/* right side: the veggie as cards, with a search and a clear button */}
        <div className="harvest-right">
          <label>Veggie</label>

          {phone && chosen ? (
            // phone: only the chosen veggie and Unselect, half a line each
            <>
              <div className="harvest-pair">
                <VeggieTile name={chosen.name} selected onClick={() => {}} />
                <VeggieTile className="unselect" name="Unselect" icon="x" selected={false} onClick={unselect} />
              </div>
              {picking && variantList}
            </>
          ) : picking && chosen ? (
            // a veggie with several sizes and qualities: its prices on the left, its card on the right,
            // the other veggies are gone, and a button to unselect
            <>
              <div className="harvest-chosen">
                <VeggieTile className="chosen-tile" name={chosen.name} selected onClick={() => {}} />
                {variantList}
              </div>
              <Button variant="danger" className="unselect-btn" onClick={unselect}>
                Unselect
              </Button>
            </>
          ) : (
            <>
              <div className="harvest-search">
                <input placeholder="Search veggie" value={search} onChange={(e) => setSearch(e.target.value)} />
                <Button variant="danger" disabled={!search} onClick={() => setSearch('')}>
                  Clear
                </Button>
              </div>

              {/* pages of cards that slide sideways, circles under them */}
              <SlidePages
                dotLabel={(n) => 'Veggies page ' + (n + 1)}
                pages={pages.map((group) => (
                  <div className="veggie-pick-grid">
                    {group.map((v) => (
                      <VeggieTile
                        key={v.id}
                        name={v.name}
                        selected={v.id === veggieId}
                        onClick={() => chooseVeggie(v)}
                      />
                    ))}
                    {/* wide screen, the 9th card: unselect the chosen veggie */}
                    {!phone && (
                      <VeggieTile
                        className="unselect"
                        name="Unselect"
                        icon="x"
                        selected={false}
                        onClick={unselect}
                      />
                    )}
                  </div>
                ))}
              />
              {shown.length === 0 && (
                <EmptyState compact icon="search-x" title="No Veggies Found">
                  Try a different name.
                </EmptyState>
              )}
            </>
          )}
        </div>
      </div>
    </Card>
  )
}
