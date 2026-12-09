import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useCycle, useIntake, useVeggiesWithPrices } from '../lib/queries'
import { amountText, money, readableDate, variantLabel } from '../lib/format'
import IntakeForm from '../components/IntakeForm'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import CompactCard from '../components/ui/CompactCard'
import ConfirmModal from '../components/ui/ConfirmModal'
import EmptyState from '../components/ui/EmptyState'
import FilterBar from '../components/ui/FilterBar'
import Pagination from '../components/ui/Pagination'
import PageSkeleton from '../components/ui/Skeleton'
import StatGrid from '../components/ui/StatGrid'
import { useIsPhone } from '../lib/useIsPhone'
import NoCycle from '../components/NoCycle'
import SearchInput from '../components/ui/SearchInput'

// records on one page
const PER_PAGE = 10

// usual sources, new ones can be typed
const DEFAULT_SOURCES = ['Farm Staff GC', 'Dasma Kadiwa', 'Local Farmers', 'TJ']

export default function HarvestLog() {
  const queryClient = useQueryClient()
  const phone = useIsPhone() // cards instead of tables

  // these 3 load at the same time
  const cycleQuery = useCycle()
  const cycleId = cycleQuery.data?.id
  const intakeQuery = useIntake(cycleId)
  const veggiesQuery = useVeggiesWithPrices()

  const rows = intakeQuery.data ?? []
  const veggies = veggiesQuery.data ?? []
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null) // the line waiting for the confirmation

  // search, filters and the page of the list
  const [search, setSearch] = useState('')
  const [sourceFilter, setSourceFilter] = useState('')
  const [veggieFilter, setVeggieFilter] = useState('')
  const [amountFilter, setAmountFilter] = useState('')
  const [page, setPage] = useState(0)

  // change a filter and go back to page 1
  function change(set: (value: string) => void, value: string) {
    set(value)
    setPage(0)
  }

  // delete a wrong line
  async function deleteRow(id: string) {
    if (!supabase) return
    const { error } = await supabase.from('supplier_intake').delete().eq('id', id)
    if (error) setError(error.message)
    else queryClient.invalidateQueries()
  }

  // total cost, and cost per source
  const totalCost = rows.reduce((sum, r) => sum + Number(r.cost), 0)
  const perSource: Record<string, number> = {}
  rows.forEach((r) => {
    perSource[r.source] = (perSource[r.source] ?? 0) + Number(r.cost)
  })

  // sources to suggest: usual ones + any used before
  const sources = [...new Set([...DEFAULT_SOURCES, ...rows.map((r) => r.source)])]

  // the list: search and filters, then 10 records per page
  const text = search.trim().toLowerCase()
  const shown = rows.filter((r) => {
    const name = r.variants.vegetables.name
    const kg = Number(r.qty) * (parseFloat(r.variants.unit) || 1)
    if (sourceFilter && r.source !== sourceFilter) return false
    if (veggieFilter && name !== veggieFilter) return false
    if (amountFilter === 'small' && kg >= 10) return false
    if (amountFilter === 'medium' && (kg < 10 || kg > 50)) return false
    if (amountFilter === 'big' && kg <= 50) return false
    if (!text) return true
    return [r.source, name, readableDate(r.intake_date)].some((t) => t.toLowerCase().includes(text))
  })
  const pageCount = Math.ceil(shown.length / PER_PAGE)
  const current = Math.min(page, Math.max(pageCount - 1, 0))
  const onPage = shown.slice(current * PER_PAGE, current * PER_PAGE + PER_PAGE)

  if (cycleQuery.isLoading || intakeQuery.isLoading || veggiesQuery.isLoading) {
    return <PageSkeleton kind="form" title />
  }

  const loadError = cycleQuery.error ?? intakeQuery.error ?? veggiesQuery.error
  if (loadError) return <p>{loadError.message}</p>

  if (!cycleId) return <NoCycle title="Harvest Log" />

  // the line that is asked about, to show what gets deleted
  const target = rows.find((r) => r.id === deleting)

  return (
    <div>
      <ConfirmModal
        open={!!deleting}
        title="Delete this harvest line?"
        confirmLabel="Yes, delete"
        requireCode
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteRow(deleting)
          setDeleting(null)
        }}
      >
        {target && (
          <p>
            <strong>
              {amountText(Number(target.qty), target.variants.unit)} {target.variants.vegetables.name}
            </strong>{' '}
            from {target.source}, {readableDate(target.intake_date)}. This can not be undone.
          </p>
        )}
      </ConfirmModal>

      <h1>Harvest Log</h1>
      {error && <p>{error}</p>}

      <IntakeForm
        cycleId={cycleId}
        veggies={veggies}
        sources={sources}
        onSaved={() => queryClient.invalidateQueries()}
      />

      {/* cost summary */}
      <div className="box">
        <div className="cost-title">
          <h2>Supplier Cost This Week</h2>
          <Badge kind="customer">Total: {money(totalCost)}</Badge>
        </div>
        {/* cost of each source (same table as the harvest list) */}
        {phone ? (
          <div className="compact-list">
            {Object.entries(perSource).map(([source, cost]) => (
              <CompactCard key={source} className="cost-card" title={source} aside={<strong>{money(cost)}</strong>} />
            ))}
            {Object.keys(perSource).length === 0 && <p>Nothing logged yet.</p>}
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Source</th>
                <th>Cost</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(perSource).map(([source, cost]) => (
                <tr key={source}>
                  <td>{source}</td>
                  <td>{money(cost)}</td>
                </tr>
              ))}
              {Object.keys(perSource).length === 0 && (
                <tr>
                  <td colSpan={2}>Nothing logged yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* intake list */}
      <div className="box">
        <h2>Harvest Log</h2>

        {/* search and filters */}
        <FilterBar
          active={[sourceFilter, veggieFilter, amountFilter].filter(Boolean).length}
          search={
            <SearchInput
              className="log-search"
              placeholder="Search source, veggie or date"
              value={search}
              onChange={(value) => change(setSearch, value)}
            />
          }
        >
          <select value={sourceFilter} onChange={(e) => change(setSourceFilter, e.target.value)}>
            <option value="">All Sources</option>
            {[...new Set(rows.map((r) => r.source))].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select value={veggieFilter} onChange={(e) => change(setVeggieFilter, e.target.value)}>
            <option value="">All Veggies</option>
            {[...new Set(rows.map((r) => r.variants.vegetables.name))].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <select value={amountFilter} onChange={(e) => change(setAmountFilter, e.target.value)}>
            <option value="">Any Amount</option>
            <option value="small">Less than 10kg</option>
            <option value="medium">10kg to 50kg</option>
            <option value="big">More than 50kg</option>
          </select>
          <Button
            variant="danger"
            disabled={!search && !sourceFilter && !veggieFilter && !amountFilter}
            onClick={() => {
              setSearch('')
              setSourceFilter('')
              setVeggieFilter('')
              setAmountFilter('')
              setPage(0)
            }}
          >
            Clear
          </Button>
        </FilterBar>

        {phone ? (
          <div className="compact-list">
            {onPage.map((r) => (
              <CompactCard
                key={r.id}
                className="harvest-card"
                title={r.variants.vegetables.name}
                aside={readableDate(r.intake_date)}
              >
                <StatGrid
                  plain
                  items={[
                    { label: 'Size & Quality', value: variantLabel(r.variants.size, r.variants.quality) },
                    { label: 'Source', value: r.source },
                    { label: 'Amount', value: amountText(Number(r.qty), r.variants.unit) },
                    { label: 'Cost', value: money(Number(r.cost)) },
                  ]}
                />
                <Button variant="text" className="text-red" onClick={() => setDeleting(r.id)}>
                  Delete
                </Button>
              </CompactCard>
            ))}
            {rows.length === 0 && <p>Nothing logged yet.</p>}
          </div>
        ) : (
          <table className="center-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Source</th>
                <th>Veggie</th>
                <th>Amount</th>
                <th>Cost</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {onPage.map((r) => (
                <tr key={r.id}>
                  <td>{readableDate(r.intake_date)}</td>
                  <td>{r.source}</td>
                  <td>
                    {r.variants.vegetables.name} ({variantLabel(r.variants.size, r.variants.quality)})
                  </td>
                  <td>{amountText(Number(r.qty), r.variants.unit)}</td>
                  <td>{money(Number(r.cost))}</td>
                  <td>
                    <button onClick={() => setDeleting(r.id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6}>Nothing logged yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
        {rows.length > 0 && shown.length === 0 && (
          <EmptyState compact icon="search-x" title="No Harvest Found">
            Try a different search or filter.
          </EmptyState>
        )}
        <Pagination
          page={current}
          pageCount={pageCount}
          onPage={setPage}
          total={shown.length}
          showing={onPage.length}
          noun="Harvest Records"
        />
      </div>
    </div>
  )
}
