import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { DEFAULT_SETTINGS, useCycle, useIntake, useOrders, useSettings } from '../lib/queries'
import { closeCycle, startCycle } from '../lib/cycles'
import { formatDay, getCycleEnd, getCycleState, startOfToday } from '../lib/cycleDates'
import { orderTotal } from '../lib/orders'
import { formatTime, money } from '../lib/format'
import { useScrollLock } from '../lib/useScrollLock'
import type { SystemSettings } from '../types'
import ConfirmModal from './ui/ConfirmModal'

// remembers the day we already asked, so each question shows once a day
const today = () => new Date().toLocaleDateString('en-CA')
const wasAsked = (key: string) => localStorage.getItem(key) === today()
const markAsked = (key: string) => localStorage.setItem(key, today())

// asks to close the cycle when it ends, or to start one when it is missing
export default function CyclePrompt() {
  const cycleQuery = useCycle()
  if (cycleQuery.isLoading) return null

  const cycle = cycleQuery.data
  const state = getCycleState(cycle?.week_start)

  if (cycle && (state.kind === 'ends-today' || state.kind === 'overdue')) {
    return <CloseAsk cycleId={cycle.id} />
  }
  if (!cycle && state.kind === 'missing') return <StartGate />
  return null
}

// "close this cycle?"
function CloseAsk({ cycleId }: { cycleId: string }) {
  const queryClient = useQueryClient()
  const cycle = useCycle().data
  const orders = useOrders(cycleId).data ?? []
  const intake = useIntake(cycleId).data ?? []

  const [asked, setAsked] = useState(wasAsked('bpm-close-asked'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false) // type the code before closing

  useScrollLock(!!cycle && !asked)
  if (!cycle || asked) return null

  const state = getCycleState(cycle.week_start)
  const revenue = orders.reduce((sum, o) => sum + orderTotal(o), 0)
  const cost = intake.reduce((sum, r) => sum + Number(r.cost), 0)
  const notDelivered = orders.filter((o) => o.status !== 'delivered').length

  // ask again tomorrow
  const later = () => {
    markAsked('bpm-close-asked')
    setAsked(true)
  }

  const close = async () => {
    setBusy(true)
    const message = await closeCycle(cycleId)
    setBusy(false)
    if (message) {
      setError(message)
      return
    }
    markAsked('bpm-close-asked')
    queryClient.invalidateQueries()
  }

  return (
    <div className="modal-bg">
      <div className="modal">
        <h2>{state.kind === 'overdue' ? 'This cycle should be closed' : 'This cycle ends today'}</h2>
        {state.kind !== 'running' && state.kind !== 'missing' && state.kind !== 'between' && (
          <p>
            Cycle: {formatDay(state.start)} to {formatDay(state.end)}
          </p>
        )}

        <table>
          <tbody>
            <tr>
              <td>Orders</td>
              <td>{orders.length}</td>
            </tr>
            <tr>
              <td>Revenue</td>
              <td>{money(revenue)}</td>
            </tr>
            <tr>
              <td>Supplier cost</td>
              <td>{money(cost)}</td>
            </tr>
            <tr>
              <td>Profit</td>
              <td>{money(revenue - cost)}</td>
            </tr>
          </tbody>
        </table>

        {notDelivered > 0 && <p>{notDelivered} order(s) are not delivered yet.</p>}
        <p>Closing keeps everything saved. You can still read it in Analytics.</p>
        {error && <p>{error}</p>}

        <button onClick={() => setConfirming(true)} disabled={busy}>
          {busy ? 'Closing...' : 'Close This Cycle'}
        </button>
        <button onClick={later}>Not now</button>

        <ConfirmModal
          open={confirming}
          title="Close this cycle?"
          confirmLabel="Yes, close it"
          requireCode
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false)
            close()
          }}
        >
          <p>Closing keeps everything saved. You can still read it in Analytics.</p>
        </ConfirmModal>
      </div>
    </div>
  )
}

// decides between the normal question and the final warning
function StartGate() {
  const queryClient = useQueryClient()
  const settings = useSettings().data ?? DEFAULT_SETTINGS
  const [now, setNow] = useState(new Date())

  // every minute: check the clock, and look again if the system started the cycle
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date())
      queryClient.invalidateQueries({ queryKey: ['cycle'] })
    }, 60000)
    return () => clearInterval(timer)
  }, [queryClient])

  // "18:05" is compared with "18:00" as text (both are HH:MM)
  const pad = (n: number) => String(n).padStart(2, '0')
  const clock = pad(now.getHours()) + ':' + pad(now.getMinutes())
  const isFinal = settings.auto_start_enabled && clock >= settings.warning_time

  return <StartAsk key={isFinal ? 'final' : 'normal'} isFinal={isFinal} settings={settings} />
}

// "start a new cycle?"
function StartAsk({ isFinal, settings }: { isFinal: boolean; settings: SystemSettings }) {
  const queryClient = useQueryClient()
  const askedKey = isFinal ? 'bpm-start-final-asked' : 'bpm-start-asked'
  const [asked, setAsked] = useState(wasAsked(askedKey))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useScrollLock(!asked)
  if (asked) return null

  const now = startOfToday()
  const autoTime = formatTime(settings.auto_start_time)

  // ask again later
  const later = () => {
    markAsked(askedKey)
    setAsked(true)
  }

  const start = async () => {
    setBusy(true)
    const message = await startCycle()
    setBusy(false)
    if (message) {
      setError(message)
      return
    }
    markAsked(askedKey)
    queryClient.invalidateQueries()
  }

  return (
    <div className="modal-bg">
      <div className="modal">
        <h2>{isFinal ? 'Last warning: no cycle yet' : "Start this week's cycle?"}</h2>
        <p>No cycle is open, so orders and harvest cannot be saved yet.</p>

        {settings.auto_start_enabled && (
          <p>
            {isFinal
              ? `If nobody starts it, the system will start the cycle automatically tonight at ${autoTime}.`
              : `If nobody starts it today, the system will start it automatically at ${autoTime}.`}
          </p>
        )}

        <p>
          If you start now, it runs {formatDay(now)} to {formatDay(getCycleEnd(now))}.
        </p>
        {error && <p>{error}</p>}

        <button onClick={start} disabled={busy}>
          {busy ? 'Starting...' : 'Start New Cycle'}
        </button>
        <button onClick={later}>
          {isFinal && settings.auto_start_enabled ? 'Let it start automatically' : 'Not now'}
        </button>
      </div>
    </div>
  )
}
