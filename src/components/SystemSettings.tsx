import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { DEFAULT_SETTINGS, useSettings } from '../lib/queries'
import { formatTime } from '../lib/format'
import type { SystemSettings as Settings } from '../types'

// system settings: the automatic start of a cycle
export default function SystemSettings() {
  const queryClient = useQueryClient()
  const { role } = useAuth()
  const settingsQuery = useSettings()
  const saved = settingsQuery.data ?? DEFAULT_SETTINGS

  // what the person is typing (null = nothing changed yet)
  const [draft, setDraft] = useState<Settings | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const values = draft ?? saved
  const isAdmin = role === 'admin'

  // change one setting on the screen
  function change(field: keyof Settings, value: string | boolean) {
    setDraft({ ...values, [field]: value })
    setMessage('')
  }

  // save all settings
  async function save() {
    if (!supabase || !draft) return
    if (!draft.auto_start_time || !draft.warning_time) {
      setMessage('Please choose both times.')
      return
    }
    setSaving(true)
    const rows = (Object.keys(draft) as (keyof Settings)[]).map((key) => ({
      key,
      value: draft[key],
      updated_at: new Date().toISOString(),
    }))
    const { error } = await supabase.from('system_settings').upsert(rows, { onConflict: 'key' })
    setSaving(false)
    if (error) {
      setMessage(error.message)
      return
    }
    setDraft(null)
    setMessage('Saved.')
    queryClient.invalidateQueries()
  }

  return (
    <div className="box">
      <h2>System Settings</h2>
      <h3>Automatic start of the weekly cycle</h3>
      <p>
        If nobody starts the cycle on Thursday, the system can start it for you. The app warns
        people before it happens.
      </p>

      {settingsQuery.error && (
        <p>
          Could not load the settings: {settingsQuery.error.message}. Run
          supabase/changes/004_system_settings.sql in Supabase.
        </p>
      )}
      {!isAdmin && <p>Only an admin can change these settings.</p>}

      <div>
        <label>
          <input
            type="checkbox"
            checked={values.auto_start_enabled}
            disabled={!isAdmin}
            onChange={(e) => change('auto_start_enabled', e.target.checked)}
          />
          Start the cycle automatically on Thursday if none is open
        </label>
      </div>

      <div>
        <label>Automatic start time</label>
        <br />
        <input
          type="time"
          value={values.auto_start_time}
          disabled={!isAdmin || !values.auto_start_enabled}
          onChange={(e) => change('auto_start_time', e.target.value)}
        />
        <div>Now: {formatTime(values.auto_start_time)}</div>
      </div>

      <div>
        <label>Show the final warning from</label>
        <br />
        <input
          type="time"
          value={values.warning_time}
          disabled={!isAdmin || !values.auto_start_enabled}
          onChange={(e) => change('warning_time', e.target.value)}
        />
        <div>Now: {formatTime(values.warning_time)}</div>
      </div>

      <p>Time zone used by the automatic start: {values.timezone}</p>

      {isAdmin && (
        <button onClick={save} disabled={!draft || saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      )}
      {message && <p>{message}</p>}
    </div>
  )
}
