import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { DEFAULT_SETTINGS, useSettings } from '../lib/queries'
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
      {/* title on the left, the on/off checkbox on the right */}
      <div className="saved-head">
        <h2>Automatic Start of the Weekly Cycle</h2>
        <label>
          <input
            type="checkbox"
            checked={values.auto_start_enabled}
            disabled={!isAdmin}
            onChange={(e) => change('auto_start_enabled', e.target.checked)}
          />
          {/* a shorter line on a phone */}
          <span className="only-wide">Start the cycle automatically on Thursday if none is open</span>
          <span className="only-phone">Automatically start the cycle on Thursday</span>
        </label>
      </div>
      <p className="auto-intro">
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

      {/* the 2 times, the time zone and Save in one row */}
      <div className="time-row">
        <div>
          <label>Automatic Start Time</label>
          <br />
          <input
            type="time"
            value={values.auto_start_time}
            disabled={!isAdmin || !values.auto_start_enabled}
            onChange={(e) => change('auto_start_time', e.target.value)}
          />
        </div>

        <div>
          <label>Show the Final Warning at</label>
          <br />
          <input
            type="time"
            value={values.warning_time}
            disabled={!isAdmin || !values.auto_start_enabled}
            onChange={(e) => change('warning_time', e.target.value)}
          />
        </div>

        {/* time zone and Save together, at the right end */}
        <div className="time-end">
          <p className="time-zone">
            <span className="only-wide">Time zone used by the automatic start: </span>
            <span className="only-phone">Time Zone: </span>
            {values.timezone}
          </p>
          {isAdmin && (
            <button onClick={save} disabled={!draft || saving}>
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          )}
        </div>
      </div>
      {message && <p>{message}</p>}
    </div>
  )
}
