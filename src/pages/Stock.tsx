import { useState } from 'react'
import { useCycle, useOrderedLines, useSupply, useVeggiesWithPrices } from '../lib/queries'
import { badgeClass, getFreshness } from '../lib/freshness'
import { readableDate, variantLabel } from '../lib/format'
import { formatCycle, formatCycleShort } from '../lib/cycleDates'
import { useIsPhone } from '../lib/useIsPhone'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import CompactCard from '../components/ui/CompactCard'
import EmptyState from '../components/ui/EmptyState'
import Pagination from '../components/ui/Pagination'
import StatGrid from '../components/ui/StatGrid'
import Tooltip from '../components/ui/Tooltip'
import Amount from '../components/Amount'
import PosterBox from '../components/PosterBox'
import NoCycle from '../components/NoCycle'
import PageSkeleton from '../components/ui/Skeleton'
import type { PosterItem } from '../components/PosterBox'
import SearchInput from '../components/ui/SearchInput'

// records on one page of a table
const PER_PAGE = 10

// one line of the pool: one veggie in one unit
type PoolRow = {
  key: string
  veggieId: string
  name: string
  unit: string
  supply: number
  ordered: number
  batches: { qty: number; daysLeft: number; label: string }[]
}

export default function Stock() {
  const phone = useIsPhone() // cards instead of tables

  // these 4 load at the same time
  const cycleQuery = useCycle()
  const cycle = cycleQuery.data
  const supplyQuery = useSupply(cycle?.id)
  const orderedQuery = useOrderedLines(cycle?.id)
  const veggiesQuery = useVeggiesWithPrices()

  const supply = supplyQuery.data ?? []
  const ordered = orderedQuery.data ?? []
  const veggies = veggiesQuery.data ?? []

  // search, filters and page of the two tables
  const [rSearch, setRSearch] = useState('')
  const [rStock, setRStock] = useState('')
  const [rFresh, setRFresh] = useState('')
  const [rPage, setRPage] = useState(0)
  const [dSearch, setDSearch] = useState('')
  const [dSource, setDSource] = useState('')
  const [dStatus, setDStatus] = useState('')
  const [dDays, setDDays] = useState('')
  const [dPage, setDPage] = useState(0)

  // build the pool: supply minus orders, per veggie and unit
  const pool: Record<string, PoolRow> = {}
  function getRow(veggieId: string, name: string, unit: string) {
    const key = veggieId + '|' + unit
    if (!pool[key]) {
      pool[key] = { key, veggieId, name, unit, supply: 0, ordered: 0, batches: [] }
    }
    return pool[key]
  }

  supply.forEach((r) => {
    const v = r.variants.vegetables
    const row = getRow(v.id, v.name, r.variants.unit)
    row.supply += Number(r.qty)

    // keep each harvest on its own (an old batch must not make the new one look old)
    const f = getFreshness(r.intake_date, v.shelf_life_days)
    row.batches.push({ qty: Number(r.qty), daysLeft: f.daysLeft, label: f.label })
  })
  ordered.forEach((r) => {
    const v = r.variants.vegetables
    getRow(v.id, v.name, r.variants.unit).ordered += Number(r.ordered_qty)
  })
  // give the orders to the harvests: fresh ones first (soonest deadline first), expired ones last
  const poolList = Object.values(pool)
    .map((r) => {
      const fresh = r.batches.filter((b) => b.daysLeft >= 0).sort((a, b) => a.daysLeft - b.daysLeft)
      const expired = r.batches.filter((b) => b.daysLeft < 0).sort((a, b) => a.daysLeft - b.daysLeft)

      let toGive = r.ordered
      const left = [...fresh, ...expired].map((b) => {
        const take = Math.min(toGive, b.qty)
        toGive -= take
        return { ...b, left: b.qty - take }
      })

      // what is still on the shelf, fresh and expired apart
      const freshLeft = left.filter((b) => b.daysLeft >= 0).reduce((sum, b) => sum + b.left, 0)
      const expiredLeft = left.filter((b) => b.daysLeft < 0).reduce((sum, b) => sum + b.left, 0)

      // badge = the fresh harvest that must go first, or Expired if only expired is left
      const next = left.find((b) => b.daysLeft >= 0 && b.left > 0)
      const label = next ? next.label : expiredLeft > 0 ? 'Expired' : ''

      return { ...r, short: toGive, freshLeft, expiredLeft, label }
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  // each harvest with its deadline, soonest first
  const batches = supply
    .map((r) => ({
      ...r,
      fresh: getFreshness(r.intake_date, r.variants.vegetables.shelf_life_days),
    }))
    .sort((a, b) => a.fresh.deadline.localeCompare(b.fresh.deadline))

  // remaining stock table: search, filters, 10 per page
  const rText = rSearch.trim().toLowerCase()
  const rShown = poolList.filter((r) => {
    if (rText && !r.name.toLowerCase().includes(rText)) return false
    if (rStock === 'short' && r.short <= 0) return false
    if (rStock === 'left' && (r.short > 0 || r.freshLeft === 0)) return false
    if (rStock === 'none' && (r.short > 0 || r.freshLeft > 0)) return false
    if (rStock === 'expired' && r.expiredLeft <= 0) return false
    if (rFresh && r.label !== rFresh) return false
    return true
  })
  const rCount = Math.ceil(rShown.length / PER_PAGE)
  const rCurrent = Math.min(rPage, Math.max(rCount - 1, 0))
  const rOnPage = rShown.slice(rCurrent * PER_PAGE, rCurrent * PER_PAGE + PER_PAGE)

  // freshness table: search, filters, 10 per page
  const dText = dSearch.trim().toLowerCase()
  const dShown = batches.filter((b) => {
    if (dSource && b.source !== dSource) return false
    if (dStatus && b.fresh.label !== dStatus) return false
    const days = b.fresh.daysLeft
    if (dDays === 'past' && days >= 0) return false
    if (dDays === 'today' && days !== 0) return false
    if (dDays === 'soon' && (days < 1 || days > 2)) return false
    if (dDays === 'later' && days < 3) return false
    if (!dText) return true
    return [b.variants.vegetables.name, b.source].some((t) => t.toLowerCase().includes(dText))
  })
  const dCount = Math.ceil(dShown.length / PER_PAGE)
  const dCurrent = Math.min(dPage, Math.max(dCount - 1, 0))
  const dOnPage = dShown.slice(dCurrent * PER_PAGE, dCurrent * PER_PAGE + PER_PAGE)

  // poster: veggies that have harvest this week
  const veggieIdsWithSupply = new Set(supply.map((r) => r.variants.vegetables.id))
  const posterItems: PosterItem[] = veggies
    .filter((v) => veggieIdsWithSupply.has(v.id))
    .flatMap((v) =>
      v.variants.map((p) => ({
        name: v.name,
        label: variantLabel(p.size, p.quality),
        unit: p.unit,
        price: p.price,
      }))
    )

  // what is left to sell
  const remaining = (r: (typeof poolList)[number]) =>
    r.short > 0 ? (
      <strong className="short-text">
        SHORT by <Amount qty={r.short} unit={r.unit} />
      </strong>
    ) : r.freshLeft === 0 ? (
      'None left'
    ) : (
      <Amount qty={r.freshLeft} unit={r.unit} />
    )

  if (
    cycleQuery.isLoading ||
    supplyQuery.isLoading ||
    orderedQuery.isLoading ||
    veggiesQuery.isLoading
  ) {
    return <PageSkeleton kind="tables" title />
  }

  const loadError = cycleQuery.error ?? supplyQuery.error ?? orderedQuery.error ?? veggiesQuery.error
  if (loadError) return <p>{loadError.message}</p>

  if (!cycle) return <NoCycle title="Stock" />

  return (
    <div>
      <div className="title-row stock-title">
        <h1>Stock</h1>
        {phone ? (
          // short dates, tap for the full ones
          <Tooltip content={'Cycle: ' + formatCycle(cycle.week_start)}>
            <Badge kind="customer">Cycle: {formatCycleShort(cycle.week_start)}</Badge>
          </Tooltip>
        ) : (
          <Badge kind="customer">Cycle: {formatCycle(cycle.week_start)}</Badge>
        )}
      </div>

      {/* supply minus orders */}
      <div className="box">
        <h2>Remaining Stock</h2>
        <div className="log-filters">
          <SearchInput
            className="log-search"
            placeholder="Search veggie"
            value={rSearch}
            onChange={(value) => {
              setRSearch(value)
              setRPage(0)
            }}
          />
          <select
            value={rStock}
            onChange={(e) => {
              setRStock(e.target.value)
              setRPage(0)
            }}
          >
            <option value="">All Stock</option>
            <option value="left">Has Stock Left</option>
            <option value="none">None Left</option>
            <option value="short">Short</option>
            <option value="expired">Has Expired</option>
          </select>
          <select
            value={rFresh}
            onChange={(e) => {
              setRFresh(e.target.value)
              setRPage(0)
            }}
          >
            <option value="">All Freshness</option>
            {[...new Set(poolList.map((r) => r.label).filter(Boolean))].map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <Button
            variant="danger"
            disabled={!rSearch && !rStock && !rFresh}
            onClick={() => {
              setRSearch('')
              setRStock('')
              setRFresh('')
              setRPage(0)
            }}
          >
            Clear
          </Button>
        </div>
        {phone ? (
          <div className="compact-list">
            {rOnPage.map((r) => (
              <CompactCard
                key={r.key}
                className="stock-card"
                title={r.name}
                aside={r.label && <span className={'badge ' + badgeClass(r.label)}>{r.label}</span>}
              >
                <StatGrid
                  plain
                  items={[
                    { label: 'Total Supply', value: <Amount qty={r.supply} unit={r.unit} /> },
                    { label: 'Ordered', value: <Amount qty={r.ordered} unit={r.unit} /> },
                    { label: 'Remaining', value: remaining(r) },
                    {
                      label: 'Expired (do not sell)',
                      value: r.expiredLeft > 0 ? <Amount qty={r.expiredLeft} unit={r.unit} /> : '-',
                    },
                  ]}
                />
              </CompactCard>
            ))}
            {poolList.length === 0 && <p>No harvest or orders yet.</p>}
          </div>
        ) : (
          <table className="center-table">
            <thead>
              <tr>
                <th>Veggie</th>
                <th>Total Supply</th>
                <th>Ordered</th>
                <th>Remaining</th>
                <th>Expired (do not sell)</th>
                <th>Freshness</th>
              </tr>
            </thead>
            <tbody>
              {rOnPage.map((r) => {
                return (
                  <tr key={r.key}>
                    <td>{r.name}</td>
                    <td>
                      <Amount qty={r.supply} unit={r.unit} />
                    </td>
                    <td>
                      <Amount qty={r.ordered} unit={r.unit} />
                    </td>
                    <td>
                      {remaining(r)}
                    </td>
                    <td>{r.expiredLeft > 0 ? <Amount qty={r.expiredLeft} unit={r.unit} /> : '-'}</td>
                    <td>{r.label === '' ? '-' : <span className={'badge ' + badgeClass(r.label)}>{r.label}</span>}</td>
                  </tr>
                )
              })}
              {poolList.length === 0 && (
                <tr>
                  <td colSpan={6}>No harvest or orders yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
        {poolList.length > 0 && rShown.length === 0 && (
          <EmptyState compact icon="search-x" title="No Stock Found">
            Try a different search or filter.
          </EmptyState>
        )}
        <Pagination
          page={rCurrent}
          pageCount={rCount}
          onPage={setRPage}
          total={rShown.length}
          showing={rOnPage.length}
          noun="Veggies"
        />
      </div>

      {/* freshness of each harvest */}
      <div className="box">
        <h2>Freshness Deadlines</h2>
        <div className="log-filters">
          <SearchInput
            className="log-search"
            placeholder="Search veggie or source"
            value={dSearch}
            onChange={(value) => {
              setDSearch(value)
              setDPage(0)
            }}
          />
          <select
            value={dSource}
            onChange={(e) => {
              setDSource(e.target.value)
              setDPage(0)
            }}
          >
            <option value="">All Sources</option>
            {[...new Set(batches.map((b) => b.source))].map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
          <select
            value={dStatus}
            onChange={(e) => {
              setDStatus(e.target.value)
              setDPage(0)
            }}
          >
            <option value="">All Status</option>
            {[...new Set(batches.map((b) => b.fresh.label))].map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <select
            value={dDays}
            onChange={(e) => {
              setDDays(e.target.value)
              setDPage(0)
            }}
          >
            <option value="">Any Days Left</option>
            <option value="past">Past Deadline</option>
            <option value="today">Last Day (0)</option>
            <option value="soon">1 to 2 Days</option>
            <option value="later">3 Days or More</option>
          </select>
          <Button
            variant="danger"
            disabled={!dSearch && !dSource && !dStatus && !dDays}
            onClick={() => {
              setDSearch('')
              setDSource('')
              setDStatus('')
              setDDays('')
              setDPage(0)
            }}
          >
            Clear
          </Button>
        </div>
        {phone ? (
          <div className="compact-list">
            {dOnPage.map((b) => (
              <CompactCard
                key={b.id}
                className="stock-card"
                title={b.variants.vegetables.name}
                aside={<span className={'badge ' + badgeClass(b.fresh.label)}>{b.fresh.label}</span>}
              >
                <StatGrid
                  plain
                  items={[
                    { label: 'Source', value: b.source },
                    { label: 'Harvested', value: readableDate(b.intake_date) },
                    { label: 'Deadline', value: readableDate(b.fresh.deadline) },
                    { label: 'Days Left', value: b.fresh.daysLeft },
                  ]}
                />
              </CompactCard>
            ))}
            {batches.length === 0 && <p>Nothing logged yet. Add harvest in the Harvest Log page.</p>}
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Veggie</th>
                <th>Source</th>
                <th>Harvested</th>
                <th>Deadline</th>
                <th className="center-cell">Days Left</th>
                <th className="center-cell">Status</th>
              </tr>
            </thead>
            <tbody>
              {dOnPage.map((b) => (
                <tr key={b.id}>
                  <td>{b.variants.vegetables.name}</td>
                  <td>{b.source}</td>
                  <td>{readableDate(b.intake_date)}</td>
                  <td>{readableDate(b.fresh.deadline)}</td>
                  <td className="center-cell">{b.fresh.daysLeft}</td>
                  <td className="center-cell">
                    <span className={'badge ' + badgeClass(b.fresh.label)}>{b.fresh.label}</span>
                  </td>
                </tr>
              ))}
              {batches.length === 0 && (
                <tr>
                  <td colSpan={6}>Nothing logged yet. Add harvest in the Harvest Log page.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
        {batches.length > 0 && dShown.length === 0 && (
          <EmptyState compact icon="search-x" title="No Harvest Found">
            Try a different search or filter.
          </EmptyState>
        )}
        <Pagination
          page={dCurrent}
          pageCount={dCount}
          onPage={setDPage}
          total={dShown.length}
          showing={dOnPage.length}
          noun="Harvest Records"
        />
      </div>

      <PosterBox weekStart={cycle.week_start} items={posterItems} />
    </div>
  )
}
