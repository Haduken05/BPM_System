import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { DEFAULT_SETTINGS, useCycle, useSettings } from '../lib/queries'
import { closeCycle, startCycle } from '../lib/cycles'
import { formatDay, getCycleState } from '../lib/cycleDates'
import { formatTime } from '../lib/format'
import Badge from './ui/Badge'
import Button from './ui/Button'
import ConfirmModal from './ui/ConfirmModal'

// sidebar box: the current cycle with real dates
export default function CycleStatus() {
  const queryClient = useQueryClient()
  const cycleQuery = useCycle()
  const cycle = cycleQuery.data
  const settings = useSettings().data ?? DEFAULT_SETTINGS
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [asking, setAsking] = useState(false) // the close confirmation

  // today's date, checked every minute so it changes at midnight
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  if (cycleQuery.isLoading) return <div className="cycle-status">Loading cycle...</div>
  if (cycleQuery.error) return <div className="cycle-status">{cycleQuery.error.message}</div>

  const state = getCycleState(cycle?.week_start)

  // start a new cycle
  async function start() {
    setBusy(true)
    setError('')
    const message = await startCycle()
    setBusy(false)
    if (message) setError(message)
    else queryClient.invalidateQueries()
  }

  // close the open cycle
  async function close() {
    if (!cycle) return
    setBusy(true)
    setError('')
    const message = await closeCycle(cycle.id)
    setBusy(false)
    if (message) setError(message)
    else queryClient.invalidateQueries()
  }

  // text, color and button for each situation
  let text: ReactNode = ''
  let warn = false
  let button = ''

  if (state.kind === 'missing') {
    text = settings.auto_start_enabled
      ? `No cycle yet. It starts by itself at ${formatTime(settings.auto_start_time)}.`
      : "No cycle yet. Start this week's cycle."
    warn = true
    button = 'Start New Cycle'
  } else if (state.kind === 'between') {
    text = settings.auto_start_enabled
      ? `No cycle. It starts by itself ${formatDay(state.nextStart)}, ${formatTime(settings.auto_start_time)}.`
      : 'No cycle is open.'
    button = 'Start New Cycle'
  } else {
    button = 'Close Cycle'
    if (state.kind === 'running') {
      text = (
        <>
          Day {state.dayNumber} of {state.totalDays}. <strong>Ends {formatDay(state.end)}</strong>
        </>
      )
    } else if (state.kind === 'ends-tomorrow') {
      text = (
        <>
          Day {state.dayNumber} of {state.totalDays}. <strong>Ends tomorrow</strong>
        </>
      )
    } else if (state.kind === 'ends-today') {
      text = (
        <>
          <strong>Ends today.</strong> Time to close it.
        </>
      )
      warn = true
    } else {
      text = `Ended ${-state.daysLeft} day(s) ago. Close it?`
      warn = true
    }
  }

  return (
    <div className={'cycle-status' + (warn ? ' warn' : '')}>
      <div className="cycle-top">
        <span className="cycle-label">Current Cycle</span>
        <Badge kind="outline">{now.toLocaleDateString('en-PH', { weekday: 'long' })}</Badge>
      </div>
      <div className="cycle-text">{text}</div>
      {button && (
        <Button variant="outline" onClick={cycle ? () => setAsking(true) : start} disabled={busy}>
          {busy ? 'Please wait...' : button}
        </Button>
      )}
      {error && <div>{error}</div>}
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
        <p>Closing keeps everything saved. You can still read it in Analytics.</p>
      </ConfirmModal>
    </div>
  )
}
