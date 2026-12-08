import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { closeCycle } from '../lib/cycles'
import { formatDay, getCycleEnd, parseDay } from '../lib/cycleDates'
import type { OrderFull } from '../types'
import Button from './ui/Button'
import Card from './ui/Card'
import ConfirmModal from './ui/ConfirmModal'
import Icon from './ui/Icon'
import { useIsPhone } from '../lib/useIsPhone'

type Props = {
  cycle: { id: string; week_start: string }
  orders: OrderFull[]
  harvestLines: number
}

// steps done so far in this cycle (worked out from the saved data)
export default function CycleProgress({ cycle, orders, harvestLines }: Props) {
  const queryClient = useQueryClient()
  const phone = useIsPhone()
  const [error, setError] = useState('')
  const [asking, setAsking] = useState(false) // the close confirmation

  const allAre = (list: string[]) => orders.length > 0 && orders.every((o) => list.includes(o.status))

  const steps = [
    { label: 'Harvest logged', done: harvestLines > 0 },
    { label: 'Orders taken', done: orders.length > 0 },
    { label: 'All orders packed', done: allAre(['packed', 'out_for_delivery', 'delivered']) },
    { label: 'All out for delivery', done: allAre(['out_for_delivery', 'delivered']) },
    { label: 'All delivered', done: allAre(['delivered']) },
  ]
  const doneCount = steps.filter((s) => s.done).length

  const notDelivered = orders.filter((o) => o.status !== 'delivered').length

  // close the cycle
  async function close() {
    const message = await closeCycle(cycle.id)
    if (message) setError(message)
    else queryClient.invalidateQueries()
  }

  return (
    <Card>
      <div className="cycle-head">
        <h2>This Cycle</h2>
        <span className="cycle-dates">
          {formatDay(parseDay(cycle.week_start))} - {formatDay(getCycleEnd(parseDay(cycle.week_start)))}
        </span>
      </div>
      <div className="steps">
        {steps.map((s, n) => (
          <div key={s.label} className={'step' + (s.done ? ' done' : '')}>
            <span className="step-no">{s.done ? '✔' : n + 1}</span>
            <span>{s.label}</span>
          </div>
        ))}
      </div>
      <div className="cycle-foot">
        {phone ? (
          // phone: short, with a check mark
          <strong className="steps-count" aria-label={doneCount + ' of ' + steps.length + ' steps done'}>
            <span className="check-circle">
              <Icon name="check" size={16} />
            </span>{' '}
            {doneCount} of {steps.length}
          </strong>
        ) : (
          <strong>
            {doneCount} of {steps.length} steps done
          </strong>
        )}
        <Button onClick={() => setAsking(true)}>Close This Cycle</Button>
      </div>
      {error && <p>{error}</p>}
      <ConfirmModal
        open={asking}
        title="Close this cycle?"
        confirmLabel="Yes, close it"
        requireCode
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false)
          close()
        }}
      >
        {notDelivered > 0 && <p className="warning">{notDelivered} order(s) are not delivered yet.</p>}
        <p>Closing keeps everything saved. You can still read it in Analytics.</p>
      </ConfirmModal>
    </Card>
  )
}
