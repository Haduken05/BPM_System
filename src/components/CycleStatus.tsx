import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { DEFAULT_SETTINGS, useCycle, useSettings } from '../lib/queries'
import { closeCycle, startCycle } from '../lib/cycles'
import { canStartToday, formatDay, getCycleState } from '../lib/cycleDates'
import { formatTime } from '../lib/format'

// sidebar box: the current cycle with real dates
export default function CycleStatus() {
  const queryClient = useQueryClient()
  const cycleQuery = useCycle()
  const cycle = cycleQuery.data
  const settings = useSettings().data ?? DEFAULT_SETTINGS
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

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
    if (!confirm('Close this cycle? You can still read it in Analytics.')) return
    setBusy(true)
    setError('')
    const message = await closeCycle(cycle.id)
    setBusy(false)
    if (message) setError(message)
    else queryClient.invalidateQueries()
  }

  // text, color and button for each situation
  let dates = ''
  let text = ''
  let warn = false
  let button = ''

  if (state.kind === 'missing') {
    text = settings.auto_start_enabled
      ? `No cycle is open. If nobody starts it, it starts automatically at ${formatTime(settings.auto_start_time)}.`
      : 'No cycle is open. Start this week\'s cycle.'
    warn = true
    button = 'Start New Cycle'
  } else if (state.kind === 'between') {
    text = 'No cycle is open. Next cycle starts ' + formatDay(state.nextStart) + '.'
    button = canStartToday() ? 'Start New Cycle' : '' // no button when it is not a start day
  } else {
    dates = formatDay(state.start) + ' to ' + formatDay(state.end)
    button = 'Close Cycle'
    if (state.kind === 'running') {
      text = `Day ${state.dayNumber} of ${state.totalDays}. Ends in ${state.daysLeft} days.`
    } else if (state.kind === 'ends-tomorrow') {
      text = `Day ${state.dayNumber} of ${state.totalDays}. Ends tomorrow.`
    } else if (state.kind === 'ends-today') {
      text = 'Ends today. Time to close it.'
      warn = true
    } else {
      text = `Ended ${-state.daysLeft} day(s) ago. Close it?`
      warn = true
    }
  }

  return (
    <div className={'cycle-status' + (warn ? ' warn' : '')}>
      <h3>Current Cycle</h3>
      {dates && <div className="dates">{dates}</div>}
      <div>{text}</div>
      {button && (
        <button onClick={cycle ? close : start} disabled={busy}>
          {busy ? 'Please wait...' : button}
        </button>
      )}
      {error && <div>{error}</div>}
    </div>
  )
}
