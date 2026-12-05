import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { closeCycle } from '../lib/cycles'
import { formatCycle } from '../lib/cycleDates'
import type { OrderFull } from '../types'

type Props = {
  cycle: { id: string; week_start: string }
  orders: OrderFull[]
  harvestLines: number
}

// steps done so far in this cycle (worked out from the saved data)
export default function CycleProgress({ cycle, orders, harvestLines }: Props) {
  const queryClient = useQueryClient()
  const [error, setError] = useState('')

  const allAre = (list: string[]) => orders.length > 0 && orders.every((o) => list.includes(o.status))

  const steps = [
    { label: 'Harvest logged', done: harvestLines > 0 },
    { label: 'Orders taken', done: orders.length > 0 },
    { label: 'All orders packed', done: allAre(['packed', 'out_for_delivery', 'delivered']) },
    { label: 'All out for delivery', done: allAre(['out_for_delivery', 'delivered']) },
    { label: 'All delivered', done: allAre(['delivered']) },
  ]
  const doneCount = steps.filter((s) => s.done).length

  // close the cycle
  async function close() {
    const notDelivered = orders.filter((o) => o.status !== 'delivered').length
    const warning = notDelivered > 0 ? `${notDelivered} order(s) are not delivered yet.\n\n` : ''
    if (!confirm(warning + 'Close this cycle? You can still read it in Analytics.')) return
    const message = await closeCycle(cycle.id)
    if (message) setError(message)
    else queryClient.invalidateQueries()
  }

  return (
    <div className="box">
      <h2>This Cycle</h2>
      <p>
        Cycle: {formatCycle(cycle.week_start)}. {doneCount} of {steps.length} steps done.
      </p>
      {steps.map((s) => (
        <div key={s.label}>
          {s.done ? '✔ ' : '○ '}
          {s.done ? <strong>{s.label}</strong> : s.label}
        </div>
      ))}
      <button onClick={close}>Close This Cycle</button>
      {error && <p>{error}</p>}
    </div>
  )
}
