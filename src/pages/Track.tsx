import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { PUBLIC_STEPS } from '../lib/status'
import { amountText, money } from '../lib/format'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import CompactCard from '../components/ui/CompactCard'
import { useIsPhone } from '../lib/useIsPhone'

type TrackedOrder = {
  code: string
  status: string
  items: { name: string; unit: string; qty: number; price: number; pending?: boolean }[]
  total: number
}

// every code starts with this, so the suki only types the 4 letters after it
const PREFIX = 'SUKI-'

// the 4 letters of a code (a full code like SUKI-K7M4 is also fine)
function fourLetters(text: string) {
  return text.toUpperCase().replace(/^SUKI-?/, '').replace(/[^A-Z0-9]/g, '').slice(0, 4)
}

// public page, no login needed
export default function Track() {
  const phone = useIsPhone()
  const [params] = useSearchParams()
  const [input, setInput] = useState(fourLetters(params.get('code') ?? ''))
  const [order, setOrder] = useState<TrackedOrder | null>(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  // look up an order by its code
  async function lookup(code: string, quiet = false) {
    if (!supabase || !code.trim()) return
    if (!quiet) setLoading(true)
    const { data, error } = await supabase.rpc('get_order_by_code', { order_code: code })
    setLoading(false)

    if (error) {
      setMessage('Something went wrong. Please try again.')
      return
    }
    if (!data) {
      setOrder(null)
      setMessage('We could not find that code. Please check it and try again.')
      return
    }
    setMessage('')
    setOrder(data as TrackedOrder)
  }

  // link with ?code=... looks up right away
  useEffect(() => {
    const code = fourLetters(params.get('code') ?? '')
    if (code) lookup(PREFIX + code)
    // eslint-disable-next-line
  }, [])

  // refresh every 30 seconds while an order is shown
  useEffect(() => {
    if (!order) return
    const timer = setInterval(() => lookup(order.code, true), 30000)
    return () => clearInterval(timer)
    // eslint-disable-next-line
  }, [order?.code])

  const step = order ? PUBLIC_STEPS.findIndex((s) => s.value === order.status) : -1

  return (
    <div className="track">
      <h1>Suki Order Tracker</h1>
      <p>Type the 4 letters of your order code (example: SUKI-K7M4, type K7M4)</p>

      <Card className="track-search">
        <div className="track-row">
          {/* SUKI- is already in the box, only the 4 letters are typed */}
          <span className="number-box track-code">
            <span className="number-prefix">SUKI -</span>
            <input
              className="number-input"
              placeholder="YOUR ORDER CODE"
              autoCapitalize="characters"
              value={input}
              onChange={(e) => setInput(fourLetters(e.target.value))}
              onKeyDown={(e) => e.key === 'Enter' && input.length === 4 && lookup(PREFIX + input)}
            />
          </span>
          <Button onClick={() => lookup(PREFIX + input)} disabled={loading || input.length !== 4}>
            {loading ? 'Looking...' : 'Track Order'}
          </Button>
        </div>
        {message && <p>{message}</p>}
      </Card>

      {order && (
        <div>
          {/* progress: same look as the This Cycle card in Orders */}
          <Card className="track-progress">
            <div className="cycle-head">
              <h2>{order.code}</h2>
              <span className="cycle-dates">{PUBLIC_STEPS[step]?.label}</span>
            </div>
            <div className="steps">
              {PUBLIC_STEPS.map((s, n) => (
                <div key={s.value} className={'step' + (n <= step ? ' done' : '')}>
                  <span className="step-no">{n <= step ? '✔' : n + 1}</span>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
            <div className="cycle-foot">
              <strong>
                {step + 1} of {PUBLIC_STEPS.length} steps done
              </strong>
            </div>
          </Card>

          <Card className="track-order">
            <h2>Your Order</h2>
            {phone ? (
              // phone: a small card per veggie, the total under them
              <>
                <div className="compact-list">
                  {order.items.map((item, i) => (
                    <CompactCard
                      key={i}
                      className="track-item"
                      title={item.name}
                      aside={<strong>{item.pending ? 'After weighing' : money(item.qty * item.price)}</strong>}
                    >
                      <span>{amountText(item.qty, item.unit)}</span>
                    </CompactCard>
                  ))}
                </div>
                <div className="details-total track-total">
                  <span>Total to pay</span>
                  <strong>{money(order.total)}</strong>
                </div>
              </>
            ) : (
              <table className="center-table">
                <thead>
                  <tr>
                    <th>Veggie</th>
                    <th>Amount</th>
                    <th>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item, i) => (
                    <tr key={i}>
                      <td>{item.name}</td>
                      <td>{amountText(item.qty, item.unit)}</td>
                      <td>{item.pending ? 'After weighing' : money(item.qty * item.price)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td>
                      <strong>Total to pay</strong>
                    </td>
                    <td></td>
                    <td>
                      <strong>{money(order.total)}</strong>
                    </td>
                  </tr>
                </tfoot>
              </table>
            )}
            <p className="hint">The final amount can change a little after we weigh your order.</p>
            {order.items.some((item) => item.pending) && (
              <p className="hint">Items ordered by piece are priced by their weight, so they are not in the total yet.</p>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
