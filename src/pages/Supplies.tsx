import { useCycle, useOrderedLines, useSupply, useVeggiesWithPrices } from '../lib/queries'
import { badgeClass, getFreshness } from '../lib/freshness'
import { variantLabel } from '../lib/format'
import { formatCycle } from '../lib/cycleDates'
import PosterBox from '../components/PosterBox'
import NoCycle from '../components/NoCycle'
import type { PosterItem } from '../components/PosterBox'

// one line of the pool: one veggie in one unit
type PoolRow = {
  key: string
  veggieId: string
  name: string
  unit: string
  supply: number
  ordered: number
  worstDays: number | null
  worstLabel: string
}

export default function Supplies() {
  // these 4 load at the same time
  const cycleQuery = useCycle()
  const cycle = cycleQuery.data
  const supplyQuery = useSupply(cycle?.id)
  const orderedQuery = useOrderedLines(cycle?.id)
  const veggiesQuery = useVeggiesWithPrices()

  const supply = supplyQuery.data ?? []
  const ordered = orderedQuery.data ?? []
  const veggies = veggiesQuery.data ?? []

  // build the pool: supply minus orders, per veggie and unit
  const pool: Record<string, PoolRow> = {}
  function getRow(veggieId: string, name: string, unit: string) {
    const key = veggieId + '|' + unit
    if (!pool[key]) {
      pool[key] = { key, veggieId, name, unit, supply: 0, ordered: 0, worstDays: null, worstLabel: '' }
    }
    return pool[key]
  }

  supply.forEach((r) => {
    const v = r.variants.vegetables
    const row = getRow(v.id, v.name, r.variants.unit)
    row.supply += Number(r.qty)

    // keep the freshness of the oldest harvest
    const f = getFreshness(r.intake_date, v.shelf_life_days)
    if (row.worstDays === null || f.daysLeft < row.worstDays) {
      row.worstDays = f.daysLeft
      row.worstLabel = f.label
    }
  })
  ordered.forEach((r) => {
    const v = r.variants.vegetables
    getRow(v.id, v.name, r.variants.unit).ordered += Number(r.ordered_qty)
  })
  const poolList = Object.values(pool).sort((a, b) => a.name.localeCompare(b.name))

  // each harvest with its deadline, soonest first
  const batches = supply
    .map((r) => ({
      ...r,
      fresh: getFreshness(r.intake_date, r.variants.vegetables.shelf_life_days),
    }))
    .sort((a, b) => a.fresh.deadline.localeCompare(b.fresh.deadline))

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

  if (
    cycleQuery.isLoading ||
    supplyQuery.isLoading ||
    orderedQuery.isLoading ||
    veggiesQuery.isLoading
  ) {
    return <p>Loading...</p>
  }

  const loadError = cycleQuery.error ?? supplyQuery.error ?? orderedQuery.error ?? veggiesQuery.error
  if (loadError) return <p>{loadError.message}</p>

  if (!cycle) return <NoCycle title="Supplies" />

  return (
    <div>
      <h1>Supplies</h1>
      <p>Cycle: {formatCycle(cycle.week_start)}</p>

      {/* supply minus orders */}
      <div className="box">
        <h2>Remaining Stock</h2>
        <table>
          <thead>
            <tr>
              <th>Veggie</th>
              <th>Total Supply</th>
              <th>Ordered</th>
              <th>Remaining</th>
              <th>Freshness</th>
            </tr>
          </thead>
          <tbody>
            {poolList.map((r) => {
              const left = r.supply - r.ordered
              return (
                <tr key={r.key}>
                  <td>{r.name}</td>
                  <td>
                    {r.supply} x {r.unit}
                  </td>
                  <td>
                    {r.ordered} x {r.unit}
                  </td>
                  <td>
                    {left < 0 ? (
                      <strong>SHORT by {Math.abs(left)}</strong>
                    ) : left === 0 ? (
                      'None left'
                    ) : (
                      left
                    )}
                  </td>
                  <td>{r.worstDays === null ? '-' : <span className={'badge ' + badgeClass(r.worstLabel)}>{r.worstLabel}</span>}</td>
                </tr>
              )
            })}
            {poolList.length === 0 && (
              <tr>
                <td colSpan={5}>No harvest or orders yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* freshness of each harvest */}
      <div className="box">
        <h2>Freshness Deadlines</h2>
        <table>
          <thead>
            <tr>
              <th>Veggie</th>
              <th>Source</th>
              <th>Harvested</th>
              <th>Deadline</th>
              <th>Days left</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {batches.map((b) => (
              <tr key={b.id}>
                <td>{b.variants.vegetables.name}</td>
                <td>{b.source}</td>
                <td>{b.intake_date}</td>
                <td>{b.fresh.deadline}</td>
                <td>{b.fresh.daysLeft}</td>
                <td>
                  <span className={'badge ' + badgeClass(b.fresh.label)}>{b.fresh.label}</span>
                </td>
              </tr>
            ))}
            {batches.length === 0 && (
              <tr>
                <td colSpan={6}>Nothing logged yet. Log harvest in Suppliers.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <PosterBox weekStart={cycle.week_start} items={posterItems} />
    </div>
  )
}
