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
  batches: { qty: number; daysLeft: number; label: string }[]
}

export default function Stock() {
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

  if (!cycle) return <NoCycle title="Stock" />

  return (
    <div>
      <h1>Stock</h1>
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
              <th>Expired (do not sell)</th>
              <th>Freshness</th>
            </tr>
          </thead>
          <tbody>
            {poolList.map((r) => {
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
                    {r.short > 0 ? (
                      <strong>SHORT by {r.short}</strong>
                    ) : r.freshLeft === 0 ? (
                      'None left'
                    ) : (
                      r.freshLeft
                    )}
                  </td>
                  <td>{r.expiredLeft > 0 ? r.expiredLeft + ' x ' + r.unit : '-'}</td>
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
                <td colSpan={6}>Nothing logged yet. Add harvest in the Harvest Log page.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <PosterBox weekStart={cycle.week_start} items={posterItems} />
    </div>
  )
}
