import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { VegetableWithVariants } from '../types'
import Button from './ui/Button'
import Card from './ui/Card'
import KgInput from './ui/KgInput'
import NumberInput from './ui/NumberInput'
import Pagination from './ui/Pagination'
import EmptyState from './ui/EmptyState'
import Icon from './ui/Icon'
import { kgText, money, parseKg, perLabel, qtyText, titleCase, unitSuffix, variantLabel } from '../lib/format'
import { veggieIcon } from '../lib/veggieIcon'
import { pieceKey } from '../lib/orders'
import { addedLines, PIECE, priced, unitsOf } from '../lib/units'
import { useIsPhone } from '../lib/useIsPhone'
import VeggiePicker from './VeggiePicker'
import SearchInput from './ui/SearchInput'

type Props = {
  veggies: VegetableWithVariants[]
  quantities: Record<string, number>
  onChange: (key: string, qty: number) => void // key = the price id, or pieceKey(price id) for a per-piece amount
  locked: string[] // ids of locked veggies (kept by the page)
  onToggleLock: (veggieId: string) => void
}

// veggies on one page (2 x 2)
const PER_PAGE = 4

// quick amounts (kilograms can be halves, pieces and packs are whole numbers)
const KG_PRESETS = [0.25, 0.5, 1, 2, 5]
const FRACTIONS: Record<number, string> = { 0.25: '1/4', 0.5: '1/2' } // how the quick buttons are written
const WHOLE_PRESETS = [1, 2, 5, 10, 20]

// add a quick amount (no more than 1000, no long decimals)
function addQty(qty: number, add: number) {
  return Math.min(1000, Math.round((qty + add) * 100) / 100)
}

// the amount box: the typing stays as typed ("1." is kept), and follows the buttons
function QtyField({
  qty,
  unit,
  disabled,
  whole,
  onChange,
}: {
  qty: number
  unit: string
  disabled: boolean
  whole: boolean // no decimals (pieces, packs...)
  onChange: (qty: number) => void
}) {
  const [text, setText] = useState(qty ? (whole ? String(qty) : kgText(qty)) : '')
  // kilos are typed as whole numbers and fractions (4 3/4), never with a decimal point
  if (!whole) {
    const shownKg = parseKg(text) === qty ? text : kgText(qty)
    return (
      <KgInput
        aria-label="Quantity"
        placeholder="Qty"
        suffix={unit}
        disabled={disabled}
        value={shownKg}
        onChange={(t) => {
          setText(t)
          onChange(parseKg(t))
        }}
      />
    )
  }
  const shown = Number(text) === qty ? text : qty ? String(qty) : ''
  return (
    <NumberInput
      aria-label="Quantity"
      placeholder="Qty"
      suffix={unit}
      decimals={whole ? 0 : 2}
      disabled={disabled}
      value={shown}
      onChange={(t) => {
        setText(t)
        onChange(Number(t) || 0)
      }}
    />
  )
}

// choose how much of each veggie (search on top, veggie cards 2 in a row)
export default function ProduceEncoder({ veggies, quantities, onChange, locked, onToggleLock }: Props) {
  const phone = useIsPhone()
  const [openId, setOpenId] = useState('') // phone: the veggie whose details are open
  const [search, setSearch] = useState('')
  const [picked, setPicked] = useState<Record<string, { size: string | null; quality: string | null; unit?: string }>>({}) // chosen size, quality and unit of each veggie
  const text = search.trim().toLowerCase()
  const shown = veggies.filter((v) => !text || v.name.toLowerCase().includes(text))

  // pages of 4 veggies (a new search goes back to page 1)
  const [page, setPage] = useState(0)
  const pageCount = Math.ceil(shown.length / PER_PAGE)
  const current = Math.min(page, Math.max(pageCount - 1, 0))
  const onPage = shown.slice(current * PER_PAGE, current * PER_PAGE + PER_PAGE)

  // everything to order one veggie: size, quality, amount, price and lock
  function details(v: VegetableWithVariants) {
    const first = priced(v)[0]
    // a new veggie with no price yet: it shows, but can not be ordered
    if (!first)
      return (
        <div className="no-price">
          <div className="veggie-icon">
            <Icon name={veggieIcon(v.name)} size={48} />
          </div>
          <h3>{v.name}</h3>
          <p className="hint">No price yet, so it can not be ordered.</p>
          <Link to="/vegetables">Add a price in Vegetables Settings</Link>
        </div>
      )

    // how it is ordered: kg, piece, pack... (asked first when there is more than one)
    const allUnits = unitsOf(v)
    const multiUnit = allUnits.length > 1
    const added = addedLines(v, quantities)
    const savedUnit = picked[v.id]?.unit
    const unit =
      savedUnit === ''
        ? '' // "Change" was pressed: ask again
        : savedUnit && allUnits.includes(savedUnit)
          ? savedUnit
          : multiUnit
            ? (added[0]?.mode ?? '') // already added one: start there
            : allUnits[0]
    const needUnit = multiUnit && !unit
    const byPiece = unit === PIECE
    // only the prices of that unit are shown (a piece order uses the per-kg prices)
    const options = priced(v).filter((x) => x.unit === (byPiece ? '1 kg' : unit))

    // the different sizes and qualities of this unit
    const sizes = [...new Set(options.map((x) => x.size))]
    const qualities = [...new Set(options.map((x) => x.quality))]

    // size and quality are chosen on their own (the first price is the start)
    const start = options[0]
    const saved = picked[v.id]
    const choice =
      saved && sizes.includes(saved.size) && qualities.includes(saved.quality)
        ? saved
        : { size: start?.size ?? null, quality: start?.quality ?? null }
    // the price of that pair (there may be none)
    const variant = options.find((x) => x.size === choice.size && x.quality === choice.quality)
    // where the amount is kept
    const key = variant ? (byPiece ? pieceKey(variant.id) : variant.id) : ''
    const qty = quantities[key] ?? 0
    const isLocked = locked.includes(v.id) || !variant
    const whole = unit !== '1 kg' // pieces, packs and fractions are whole numbers
    // what is selected for this veggie (any size, quality and unit)
    const chosen = added

    // pick a size or a quality, the other one stays as it is
    function pick(kind: 'size' | 'quality', value: string | null) {
      setPicked({ ...picked, [v.id]: { ...choice, [kind]: value, unit } })
    }

    // pick how it is sold (its first size and quality are selected), '' = ask again
    function pickUnit(value: string) {
      const first = priced(v).find((x) => x.unit === (value === PIECE ? '1 kg' : value))
      setPicked({ ...picked, [v.id]: { size: first?.size ?? null, quality: first?.quality ?? null, unit: value } })
    }

    return (
      <div>
        {/* top: icon on the left, size and quality buttons on the right (2 columns) */}
        <div className="veggie-top">
          {/* icon and name in their own card */}
          <Card className="veggie-left">
            <div className="veggie-icon">
              <Icon name={veggieIcon(v.name)} size={48} />
            </div>
            <h3>{v.name}</h3>
          </Card>
          {!needUnit && (
          <div className="variant-cols">
            <div className="variant-col">
              {sizes.map((size) => (
                <Button
                  key={size ?? 'none'}
                  variant={size === choice.size ? 'primary' : 'outline'}
                  className="variant-btn"
                  disabled={locked.includes(v.id)}
                  onClick={() => pick('size', size)}
                >
                  {titleCase(size)}
                </Button>
              ))}
            </div>
            <div className="variant-col">
              {qualities.map((quality) => (
                <Button
                  key={quality ?? 'none'}
                  variant={quality === choice.quality ? 'primary' : 'outline'}
                  className="variant-btn"
                  disabled={locked.includes(v.id)}
                  onClick={() => pick('quality', quality)}
                >
                  {titleCase(quality)}
                </Button>
              ))}
            </div>
          </div>
          )}
        </div>
        {needUnit ? (
        <div className="qty-block">
          <Card className="qty-card unit-ask">
            <p>How will they order {v.name}?</p>
            <div className="unit-pick">
              {allUnits.map((u) => (
                <Button key={u} variant="outline" disabled={locked.includes(v.id)} onClick={() => pickUnit(u)}>
                  {perLabel(u)}
                </Button>
              ))}
            </div>
          </Card>
        </div>
        ) : (
        <div className="qty-block">
        {/* a card with the amount, Clear and the quick amounts */}
        <Card className="qty-card">
        {/* row 0: how it is sold, with a way back to the question */}
        {multiUnit && (
          <div className="unit-bar">
            <strong>{perLabel(unit)}</strong>
            <Button variant="outline" disabled={locked.includes(v.id)} onClick={() => setPicked({ ...picked, [v.id]: { ...choice, unit: '' } })}>
              Change
            </Button>
          </div>
        )}
        {/* row 1: the amount (with its unit inside) and Clear */}
        <div className="qty-row">
          <QtyField
            key={variant?.id ?? 'none'}
            qty={qty}
            unit={unit === PIECE ? 'piece' : unitSuffix(unit || first.unit)}
            whole={whole}
            disabled={isLocked}
            onChange={(q) => variant && onChange(key, q)}
          />
          <Button
            variant="danger"
            disabled={isLocked}
            onClick={() => variant && onChange(key, 0)}
          >
            Clear
          </Button>
        </div>
        {/* row 2: quick amounts, each click adds to the amount */}
        <div className="qty-presets">
          {(whole ? WHOLE_PRESETS : KG_PRESETS).map((p) => (
            <Button
              key={p}
              variant="outline"
              disabled={isLocked}
              onClick={() => variant && onChange(key, addQty(qty, p))}
            >
              {FRACTIONS[p] ?? p}
            </Button>
          ))}
        </div>
        </Card>
        {/* row 3: price and amount selected on the left, lock on the right */}
        <div className="qty-foot">
          <div className="qty-summary">
            {variant
              ? byPiece
                ? qtyText(qty, unit) + ' - ' + money(variant.price) + '/kg after weighing'
                : qtyText(qty, unit) + ' = ' + money(variant.price * qty)
              : 'No price for this pair'}
          </div>
          <Button
            variant="outline"
            className={'lock-btn' + (locked.includes(v.id) ? ' locked' : '')}
            disabled={chosen.length === 0}
            title={chosen.length === 0 ? 'Add an amount first, then you can lock this veggie' : undefined}
            onClick={() => onToggleLock(v.id)}
          >
            <Icon name={locked.includes(v.id) ? 'lock' : 'unlock'} size={18} />
            {locked.includes(v.id) ? 'Locked' : 'Lock'}
          </Button>
        </div>
        {/* locked: show every size and quality with how many */}
        {locked.includes(v.id) && (
          <div className="lock-lines">
            {chosen.map((x) => (
              <div key={x.key}>
                <span>{variantLabel(x.variant.size, x.variant.quality) + (multiUnit ? ' - ' + perLabel(x.mode) : '')}</span>
                <strong>{qtyText(quantities[x.key], x.mode)}</strong>
              </div>
            ))}
          </div>
        )}
        </div>
        )}
      </div>
    )
  }

  // phone: pick a veggie card first, then its details
  if (phone) {
    const open = veggies.find((v) => v.id === openId)
    const hasAdded = (v: VegetableWithVariants) => addedLines(v, quantities).length > 0
    return (
      <Card className="produce-phone">
        <VeggiePicker
          veggies={veggies}
          chosenId={openId}
          onChoose={(v) => setOpenId(v.id)}
          onUnselect={() => setOpenId('')}
          note={(v) => (locked.includes(v.id) ? 'Locked' : hasAdded(v) ? 'Added' : undefined)}
        >
          {open && details(open)}
        </VeggiePicker>
        {veggies.length === 0 && <p>No veggies with prices yet. Add them in Vegetables Settings.</p>}
      </Card>
    )
  }

  return (
    <Card>
      <SearchInput
        className="produce-search"
        placeholder="Search veggies"
        value={search}
        onChange={(value) => {
          setSearch(value)
          setPage(0)
        }}
      />

      <div className="veggie-grid">
      {onPage.map((v) => (
        <Card key={v.id} className="veggie-card">
          {details(v)}
        </Card>
      ))}
      </div>
      {veggies.length === 0 && <p>No veggies with prices yet. Add them in Vegetables Settings.</p>}
      {veggies.length > 0 && shown.length === 0 && (
        <EmptyState compact icon="search-x" title="No Veggies Found">
          Try a different name.
        </EmptyState>
      )}
      <Pagination
        page={current}
        pageCount={pageCount}
        onPage={setPage}
        total={shown.length}
        showing={onPage.length}
        noun="Showing Veggies"
      />
    </Card>
  )
}
