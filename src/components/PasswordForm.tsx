import { useState } from 'react'
import { supabase } from '../lib/supabase'
import Button from './ui/Button'
import Card from './ui/Card'

// the logged in user changes their own password
export default function PasswordForm() {
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  async function save() {
    if (!supabase) return
    if (password.length < 8) return setMessage('The password needs at least 8 characters.')
    if (password !== again) return setMessage('The two passwords are not the same.')

    setSaving(true)
    const { error } = await supabase.auth.updateUser({ password })
    setSaving(false)
    if (error) return setMessage(error.message)

    setPassword('')
    setAgain('')
    setMessage('Password changed.')
  }

  return (
    <Card>
      <h2>Change Password</h2>
      {/* new password, again, and the save button in one row (same layout as My Name) */}
      <div className="name-row">
        <div>
          <label>New password</label>
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setMessage('') }}
          />
        </div>
        <div>
          <label>Type it again</label>
          <input
            type="password"
            autoComplete="new-password"
            value={again}
            onChange={(e) => { setAgain(e.target.value); setMessage('') }}
          />
        </div>
        <Button onClick={save} disabled={!password || !again || saving}>
          {saving ? 'Saving...' : 'Change Password'}
        </Button>
      </div>
      {message && <p>{message}</p>}
    </Card>
  )
}
