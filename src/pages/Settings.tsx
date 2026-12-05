import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useAllVeggies } from '../lib/queries'
import VeggiePanel from '../components/VeggiePanel'
import SystemSettings from '../components/SystemSettings'

export default function Settings() {
  const queryClient = useQueryClient()
  const veggiesQuery = useAllVeggies()
  const veggies = veggiesQuery.data ?? []

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [error, setError] = useState('')
  const [showHidden, setShowHidden] = useState(false)

  // add new veggie
  async function addVeggie() {
    if (!supabase || !newName.trim()) return
    setError('')
    const { data, error } = await supabase
      .from('vegetables')
      .insert({ name: newName.trim() })
      .select()
      .single()
    if (error) {
      setError('Could not add. The name may already be used. ' + error.message)
      return
    }
    setNewName('')
    setAdding(false)
    await queryClient.invalidateQueries() // reload the lists
    setSelectedId(data.id) // open the new veggie
  }

  // hidden veggies only show when the checkbox is ticked
  const shown = veggies.filter((v) => v.active || showHidden)
  const selected = shown.find((v) => v.id === selectedId)
  const message = error || veggiesQuery.error?.message

  return (
    <div>
      <h1>Settings</h1>
      <h2>Vegetables</h2>
      {message && <p>{message}</p>}
      {veggiesQuery.isLoading && <p>Loading...</p>}

      <label>
        <input
          type="checkbox"
          checked={showHidden}
          onChange={(e) => setShowHidden(e.target.checked)}
        />
        Show hidden veggies
      </label>

      {/* veggie grid */}
      <div className="grid">
        {shown.map((v) => (
          <button
            key={v.id}
            className={
              'veggie-box' +
              (v.id === selectedId ? ' selected' : '') +
              (v.active ? '' : ' hidden-item')
            }
            onClick={() => setSelectedId(v.id)}
          >
            {v.name}
            {!v.active && <div>(hidden)</div>}
          </button>
        ))}

        {/* add new veggie box */}
        {adding ? (
          <div className="veggie-box">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Veggie name"
              autoFocus
            />
            <div>
              <button onClick={addVeggie}>Save</button>
              <button onClick={() => setAdding(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <button className="veggie-box" onClick={() => setAdding(true)}>
            + Add New Veggie
          </button>
        )}
      </div>

      {/* settings of the clicked veggie */}
      {selected && (
        <VeggiePanel key={selected.id} veggie={selected} onClose={() => setSelectedId(null)} />
      )}

      <SystemSettings />
    </div>
  )
}
