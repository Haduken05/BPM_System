import { useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Suki } from '../types'

type Props = {
  customers: Suki[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onAdded: (customer: Suki) => void
}

// step 1: pick a suki, or quick add a new one
export default function CustomerPicker({ customers, selectedId, onSelect, onAdded }: Props) {
  const [search, setSearch] = useState('')
  const [quickAdd, setQuickAdd] = useState(false)
  const [name, setName] = useState('')
  const [alias, setAlias] = useState('')
  const [error, setError] = useState('')

  const selected = customers.find((c) => c.id === selectedId)

  // search by name or messenger name
  const text = search.trim().toLowerCase()
  const matches = customers
    .filter(
      (c) =>
        !text ||
        c.full_name.toLowerCase().includes(text) ||
        c.messenger_name?.toLowerCase().includes(text)
    )
    .slice(0, 8)

  // quick add a new suki
  async function addSuki() {
    if (!supabase) return
    if (!name.trim()) {
      setError('Enter the name.')
      return
    }
    const { data, error } = await supabase
      .from('suki')
      .insert({ full_name: name.trim(), messenger_name: alias.trim() || null })
      .select()
      .single()
    if (error) {
      setError(error.message)
      return
    }
    onAdded(data as Suki)
    setName('')
    setAlias('')
    setQuickAdd(false)
    setError('')
  }

  return (
    <div className="box">
      <h2>Step 1: Select Suki</h2>

      {selected ? (
        <div>
          <strong>{selected.full_name}</strong>
          {selected.messenger_name && <span> ({selected.messenger_name})</span>}
          <button onClick={() => onSelect(null)}>Change</button>
        </div>
      ) : (
        <div>
          <input
            placeholder="Search name or messenger name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div>
            {matches.map((c) => (
              <div key={c.id}>
                <button onClick={() => onSelect(c.id)}>
                  {c.full_name} {c.messenger_name && '(' + c.messenger_name + ')'}
                </button>
              </div>
            ))}
            {matches.length === 0 && <p>No match.</p>}
          </div>

          {quickAdd ? (
            <div className="box">
              <input
                placeholder="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <input
                placeholder="Messenger name"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
              />
              <button onClick={addSuki}>Save</button>
              <button onClick={() => setQuickAdd(false)}>Cancel</button>
              {error && <p>{error}</p>}
            </div>
          ) : (
            <button onClick={() => setQuickAdd(true)}>+ Quick Add Suki</button>
          )}
        </div>
      )}
    </div>
  )
}
