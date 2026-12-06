import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useCycle, useIntake, useVeggiesWithPrices } from '../lib/queries'
import { money, variantLabel } from '../lib/format'
import IntakeForm from '../components/IntakeForm'
import NoCycle from '../components/NoCycle'

// usual sources, new ones can be typed
const DEFAULT_SOURCES = ['Farm Staff GC', 'Dasma Kadiwa', 'Local Farmers', 'TJ']

export default function HarvestLog() {
  const queryClient = useQueryClient()

  // these 3 load at the same time
  const cycleQuery = useCycle()
  const cycleId = cycleQuery.data?.id
  const intakeQuery = useIntake(cycleId)
  const veggiesQuery = useVeggiesWithPrices()

  const rows = intakeQuery.data ?? []
  const veggies = veggiesQuery.data ?? []
  const [error, setError] = useState('')

  // delete a wrong line
  async function deleteRow(id: string) {
    if (!supabase) return
    if (!confirm('Delete this harvest line?')) return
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

  if (cycleQuery.isLoading || intakeQuery.isLoading || veggiesQuery.isLoading) {
    return <p>Loading...</p>
  }

  const loadError = cycleQuery.error ?? intakeQuery.error ?? veggiesQuery.error
  if (loadError) return <p>{loadError.message}</p>

  if (!cycleId) return <NoCycle title="Harvest Log" />

  return (
    <div>
      <h1>Harvest Log</h1>
      <p>Log what the farmers and suppliers actually harvested this week.</p>
      {error && <p>{error}</p>}

      <IntakeForm
        cycleId={cycleId}
        veggies={veggies}
        sources={sources}
        onSaved={() => queryClient.invalidateQueries()}
      />

      {/* cost summary */}
      <div className="box">
        <h2>Supplier Cost This Week</h2>
        <h3>Total: {money(totalCost)}</h3>
        {Object.entries(perSource).map(([source, cost]) => (
          <div key={source}>
            {source}: {money(cost)}
          </div>
        ))}
      </div>

      {/* intake list */}
      <div className="box">
        <h2>Harvest Log</h2>
        <table>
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
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.intake_date}</td>
                <td>{r.source}</td>
                <td>
                  {r.variants.vegetables.name} ({variantLabel(r.variants.size, r.variants.quality)})
                </td>
                <td>
                  {r.qty} x {r.variants.unit}
                </td>
                <td>{money(Number(r.cost))}</td>
                <td>
                  <button onClick={() => deleteRow(r.id)}>Delete</button>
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
      </div>
    </div>
  )
}
