import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { VegetableWithVariants } from '../types'
import Button from './ui/Button'
import Card from './ui/Card'
import NumberInput from './ui/NumberInput'
import Pagination from './ui/Pagination'
import Icon from './ui/Icon'
import type { IconName } from './ui/Icon'
import { money, titleCase, unitName, variantLabel } from '../lib/format'

type Props = {
  veggies: VegetableWithVariants[]
  quantities: Record<string, number>
  onChange: (variantId: string, qty: number) => void
  locked: string[] // ids of locked veggies (kept by the page)
  onToggleLock: (veggieId: string) => void
}

// veggies on one page (2 x 2)
const PER_PAGE = 4

// quick amounts
const PRESETS = [0.5, 1, 2, 5, 10]

// add a quick amount (no more than 1000, no long decimals)
function addQty(qty: number, add: number) {
  return Math.min(1000, Math.round((qty + add) * 100) / 100)
}

// the amount box: the typing stays as typed ("1." is kept), and follows the buttons
function QtyField({
  qty,
  unit,
  disabled,
  onChange,
}: {
  qty: number
  unit: string
  disabled: boolean
  onChange: (qty: number) => void
}) {
  const [text, setText] = useState(qty ? String(qty) : '')
  const shown = Number(text) === qty ? text : qty ? String(qty) : ''
  return (
    <NumberInput
      aria-label="Quantity"
      placeholder="Qty"
      suffix={unit}
      disabled={disabled}
      value={shown}
      onChange={(t) => {
        setText(t)
        onChange(Number(t) || 0)
      }}
    />
  )
}

// a picture for a veggie, picked from its name (any other veggie gets a leaf)
function veggieIcon(name: string): IconName {
  const n = name.toLowerCase()
  if (/carrot|radish|sweet potato/.test(n)) return 'carrot'
  if (/apple|tomato|banana|fruit|mango|papaya/.test(n)) return 'apple'
  if (/corn|rice|wheat/.test(n)) return 'wheat'
  if (/sprout|bean|pechay|bok|kangkong|malunggay/.test(n)) return 'sprout'
  return 'leaf'
}

// choose how much of each veggie (search on top, veggie cards 2 in a row)
export default function ProduceEncoder({ veggies, quantities, onChange, locked, onToggleLock }: Props) {
  const [search, setSearch] = useState('')
  const [picked, setPicked] = useState<Record<string, { size: string | null; quality: string | null }>>({}) // chosen size and quality of each veggie
  const text = search.trim().toLowerCase()
  const shown = veggies.filter((v) => !text || v.name.toLowerCase().includes(text))

  // pages of 4 veggies (a new search goes back to page 1)
  const [page, setPage] = useState(0)
  const pageCount = Math.ceil(shown.length / PER_PAGE)
  const current = Math.min(page, Math.max(pageCount - 1, 0))
  const onPage = shown.slice(current * PER_PAGE, current * PER_PAGE + PER_PAGE)

  return (
    <Card>
      <input
        className="produce-search"
        placeholder="Search veggies"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          setPage(0)
        }}
      />

      <div className="veggie-grid">
      {onPage.map((v) => (
        <Card key={v.id} className="veggie-card">
          {(() => {
            const first = v.variants[0]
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

            // size and quality are chosen on their own (the first price is the start)
            const choice = picked[v.id] ?? { size: first.size, quality: first.quality }
            // the price of that pair (there may be none)
            const variant = v.variants.find((x) => x.size === choice.size && x.quality === choice.quality)
            const qty = variant ? (quantities[variant.id] ?? 0) : 0
            const isLocked = locked.includes(v.id) || !variant
            // what is selected for this veggie (any size and quality)
            const chosen = v.variants.filter((x) => (quantities[x.id] ?? 0) > 0)

            // the different sizes and qualities of this veggie
            const sizes = [...new Set(v.variants.map((x) => x.size))]
            const qualities = [...new Set(v.variants.map((x) => x.quality))]

            // pick a size or a quality, the other one stays as it is
            function pick(kind: 'size' | 'quality', value: string | null) {
              setPicked({ ...picked, [v.id]: { ...choice, [kind]: value } })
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
                </div>
                <div className="qty-block">
                {/* a card with the amount, Clear and the quick amounts */}
                <Card className="qty-card">
                {/* row 1: the amount (with its unit inside) and Clear */}
                <div className="qty-row">
                  <QtyField
                    key={variant?.id ?? 'none'}
                    qty={qty}
                    unit={unitName((variant ?? first).unit)}
                    disabled={isLocked}
                    onChange={(q) => variant && onChange(variant.id, q)}
                  />
                  <Button
                    variant="danger"
                    disabled={isLocked}
                    onClick={() => variant && onChange(variant.id, 0)}
                  >
                    Clear
                  </Button>
                </div>
                {/* row 2: quick amounts, each click adds to the amount */}
                <div className="qty-presets">
                  {PRESETS.map((p) => (
                    <Button
                      key={p}
                      variant="outline"
                      disabled={isLocked}
                      onClick={() => variant && onChange(variant.id, addQty(qty, p))}
                    >
                      {p}
                    </Button>
                  ))}
                </div>
                </Card>
                {/* row 3: price and amount selected on the left, lock on the right */}
                <div className="qty-foot">
                  <div className="qty-summary">
                    {variant
                      ? money(variant.price) + ' - ' + qty + unitName(variant.unit)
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
                      <div key={x.id}>
                        <span>{variantLabel(x.size, x.quality)}</span>
                        <strong>
                          {quantities[x.id]}
                          {unitName(x.unit)}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
                </div>
              </div>
            )
          })()}
        </Card>
      ))}
      </div>
      {veggies.length === 0 && <p>No veggies with prices yet. Add them in Vegetables Settings.</p>}
      {veggies.length > 0 && shown.length === 0 && <p>No veggie matches your search.</p>}
      <Pagination
        page={current}
        pageCount={pageCount}
        onPage={setPage}
        summary={shown.length + ' Showing Veggies'}
      />
    </Card>
  )
}
