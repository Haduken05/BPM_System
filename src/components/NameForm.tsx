import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

// the logged in user types their own first and last name
export default function NameForm() {
  const { session, firstName, lastName, reloadProfile } = useAuth()

  // what is typed (null = nothing changed yet)
  const [first, setFirst] = useState<string | null>(null)
  const [last, setLast] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const firstValue = first ?? firstName
  const lastValue = last ?? lastName
  const changed = first !== null || last !== null

  async function save() {
    if (!supabase || !session) return
    if (!firstValue.trim() || !lastValue.trim()) {
      setMessage('Please type both your first name and last name.')
      return
    }
    setSaving(true)
    const { error } = await supabase
      .from('profiles')
      .update({ first_name: firstValue.trim(), last_name: lastValue.trim() })
      .eq('id', session.user.id)
    setSaving(false)
    if (error) {
      setMessage(error.message)
      return
    }
    setFirst(null)
    setLast(null)
    setMessage('Saved.')
    reloadProfile()
  }

  return (
    <div className="box">
      <h2>My Name</h2>
      {/* first name, last name and the save button in one row */}
      <div className="name-row">
        <div>
          <label>First name</label>
          <input value={firstValue} onChange={(e) => { setFirst(e.target.value); setMessage('') }} />
        </div>
        <div>
          <label>Last name</label>
          <input value={lastValue} onChange={(e) => { setLast(e.target.value); setMessage('') }} />
        </div>
        <button onClick={save} disabled={!changed || saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
      {message && <p>{message}</p>}
    </div>
  )
}
