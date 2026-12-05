import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { PUBLIC_STEPS } from '../lib/status'
import { money } from '../lib/format'

type TrackedOrder = {
  code: string
  status: string
  items: { name: string; unit: string; qty: number; price: number }[]
  total: number
}

// public page, no login needed
export default function Track() {
  const [params] = useSearchParams()
  const [input, setInput] = useState(params.get('code') ?? '')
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
    const code = params.get('code')
    if (code) lookup(code)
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
      <p>Enter your order code (example: SUKI-K7M4)</p>

      <div className="box">
        <input
          placeholder="SUKI-XXXX"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && lookup(input)}
        />
        <button onClick={() => lookup(input)} disabled={loading}>
          {loading ? 'Looking...' : 'Track Order'}
        </button>
        {message && <p>{message}</p>}
      </div>

      {order && (
        <div>
          <div className="box">
            <h2>{order.code}</h2>

            {/* progress steps */}
            {PUBLIC_STEPS.map((s, i) => (
              <div key={s.value}>
                {i < step ? '✔ ' : i === step ? '● ' : '○ '}
                {i === step ? <strong>{s.label} (now)</strong> : s.label}
              </div>
            ))}
          </div>

          <div className="box">
            <h2>Your Order</h2>
            {order.items.map((item, i) => (
              <div key={i}>
                {item.name}: {item.qty} x {item.unit} = {money(item.qty * item.price)}
              </div>
            ))}
            <h3>Total to pay: {money(order.total)}</h3>
            <p>The final amount can change a little after we weigh your order.</p>
          </div>
        </div>
      )}
    </div>
  )
}
