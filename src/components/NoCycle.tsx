import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { startCycle } from '../lib/cycles'
import { DEFAULT_SETTINGS, useSettings } from '../lib/queries'
import { formatDay, getAutoStartDay } from '../lib/cycleDates'
import { formatTime } from '../lib/format'
import Button from './ui/Button'
import Card from './ui/Card'

// shown on a page when there is no open cycle
export default function NoCycle({ title }: { title: string }) {
  const queryClient = useQueryClient()
  const settings = useSettings().data ?? DEFAULT_SETTINGS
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
    <Card>
      <h1>{title}</h1>
      <p>There is no open cycle, so nothing can be saved here yet.</p>

      <Button onClick={start} disabled={busy}>
        {busy ? 'Starting...' : 'Start New Cycle'}
      </Button>

      {settings.auto_start_enabled && (
        <p className="hint">
          If nobody starts one, the system starts it by itself on {formatDay(getAutoStartDay())} at{' '}
          {formatTime(settings.auto_start_time)}.
        </p>
      )}
      {error && <p>{error}</p>}
    </Card>
  )
}
