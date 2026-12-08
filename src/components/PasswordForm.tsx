import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import Button from './ui/Button'
import Card from './ui/Card'
import PasswordInput from './ui/PasswordInput'

// the logged in user changes their own password
export default function PasswordForm() {
  const { session } = useAuth()
  const [old, setOld] = useState('')
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  async function save() {
    const email = session?.user.email
    if (!supabase || !email) return
    if (password.length < 8) return setMessage('The password needs at least 8 characters.')
    if (password !== again) return setMessage('The two passwords are not the same.')

    setSaving(true)
    // check the old password: log in with it again
    const check = await supabase.auth.signInWithPassword({ email, password: old })
    if (check.error) {
      setSaving(false)
      return setMessage(
        check.error.code === 'invalid_credentials' ? 'Your old password is not right.' : check.error.message
      )
    }

    // current_password lets Supabase check it too, if the project asks for it
    const { error } = await supabase.auth.updateUser({ password, current_password: old })
    setSaving(false)
    if (error) return setMessage(error.message)

    setOld('')
    setPassword('')
    setAgain('')
    setMessage('Password changed.')
  }

  return (
    <Card>
      <h2>Change Password</h2>
      {/* old password, new password, again, and the save button in one row (same layout as My Name) */}
      <div className="name-row">
        <div>
          <label>Old password</label>
          <PasswordInput
            autoComplete="current-password"
            value={old}
            onChange={(e) => { setOld(e.target.value); setMessage('') }}
          />
        </div>
        <div>
          <label>New password</label>
          <PasswordInput
            autoComplete="new-password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setMessage('') }}
          />
        </div>
        <div>
          <label>Type it again</label>
          <PasswordInput
            autoComplete="new-password"
            value={again}
            onChange={(e) => { setAgain(e.target.value); setMessage('') }}
          />
        </div>
        <Button onClick={save} disabled={!old || !password || !again || saving}>
          {saving ? 'Saving...' : 'Change Password'}
        </Button>
      </div>
      {message && <p>{message}</p>}
    </Card>
  )
}
