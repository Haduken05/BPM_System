import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { startCycle } from '../lib/cycles'
import { canStartToday, formatDay, getNextThursday, startOfToday } from '../lib/cycleDates'

// shown on a page when there is no open cycle
export default function NoCycle({ title }: { title: string }) {
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function start() {
    setBusy(true)
    setError('')
    const message = await startCycle()
    setBusy(false)
    if (message) setError(message)
    else queryClient.invalidateQueries()
  }

  return (
    <div className="box">
      <h1>{title}</h1>
      <p>There is no open cycle, so nothing can be saved here yet.</p>

      {canStartToday() ? (
        <button onClick={start} disabled={busy}>
          {busy ? 'Starting...' : 'Start New Cycle'}
        </button>
      ) : (
        <p>Cycles can only be started on a Thursday. Next start: {formatDay(getNextThursday(startOfToday()))}.</p>
      )}
      {error && <p>{error}</p>}
    </div>
  )
}
