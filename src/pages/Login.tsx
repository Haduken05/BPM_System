import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import PasswordInput from '../components/ui/PasswordInput'

export default function Login() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('') // username or email
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // already logged in, go to the app
  if (session) return <Navigate to="/orders" replace />

  // log in with a username (or an email) and a password
  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) {
      setError('Supabase keys are missing in .env')
      return
    }
    setBusy(true)
    setError('')
    let email = name.trim()
    if (!email.includes('@')) {
      // a username: ask the database which email it belongs to
      const { data } = await supabase.rpc('email_for_username', { name: email })
      email = typeof data === 'string' ? data : ''
    }
    const { error } = email ? await supabase.auth.signInWithPassword({ email, password }) : { error: true }
    setBusy(false)
    if (error) {
      setError('Wrong username or password.')
      return
    }
    navigate('/orders')
  }

  return (
    <div className="box login">
      <h1>Suki System</h1>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Username</label>
          <br />
          <input
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Username or email"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Password</label>
          <PasswordInput
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {error && <p>{error}</p>}
        <button type="submit" disabled={busy}>
          {busy ? 'Logging in...' : 'Log in'}
        </button>
      </form>
    </div>
  )
}
