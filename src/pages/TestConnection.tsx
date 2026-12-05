import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// checks if the app can reach supabase
export default function TestConnection() {
  const [msg, setMsg] = useState('Checking...')

  useEffect(() => {
    async function check() {
      if (!supabase) {
        setMsg('No keys found. Check your .env file and restart npm run dev.')
        return
      }
      // ask for a table that does not exist yet
      const { error } = await supabase.from('ping').select('*').limit(1)
      // "table not found" still means supabase answered
      if (!error || error.code === 'PGRST205' || error.code === '42P01') {
        setMsg('Connected to Supabase!')
      } else {
        setMsg('Problem: ' + error.message)
      }
    }
    check()
  }, [])

  return (
    <div className="box">
      <h1>Supabase Connection Test</h1>
      <p>{msg}</p>
    </div>
  )
}
