import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useIsPhone } from '../lib/useIsPhone'
import type { Suki } from '../types'
import Badge from './ui/Badge'
import Button from './ui/Button'
import Card from './ui/Card'
import SearchInput from './ui/SearchInput'

type Props = {
  customers: Suki[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onAdded: (customer: Suki) => void
}

// step 1: pick a suki, or quick add a new one
export default function CustomerPicker({ customers, selectedId, onSelect, onAdded }: Props) {
  const phone = useIsPhone()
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
    <>
      <Card>
        {selected ? (
          // chosen: one row with the name and a red Change button on the right
          <div className="picker-selected">
            <span>
              Selected Suki Customer:{' '}
              <Badge kind="customer">
                {selected.full_name}
                {selected.messenger_name && ' (' + selected.messenger_name + ')'}
              </Badge>
            </span>
            {/* phone: red words only */}
            <Button
              variant={phone ? 'text' : 'danger'}
              className={phone ? 'text-red' : ''}
              onClick={() => onSelect(null)}
            >
              Change
            </Button>
          </div>
        ) : (
          <div>
            <h2>Select your Suki Customer</h2>
            {/* search bar with the quick add button beside it */}
            <div className="picker-search">
              <SearchInput
                placeholder="Search name or messenger name"
                value={search}
                onChange={setSearch}
              />
              {!quickAdd && (
                <Button variant="outline" onClick={() => setQuickAdd(true)}>
                  + Quick Add Suki Customer
                </Button>
              )}
            </div>

            {/* existing customers: border only, no background */}
            <div className="picker-list">
              {matches.map((c) => (
                <Button key={c.id} variant="outline" onClick={() => onSelect(c.id)}>
                  {c.full_name} {c.messenger_name && '(' + c.messenger_name + ')'}
                </Button>
              ))}
              {matches.length === 0 && <p>No match.</p>}
            </div>
          </div>
        )}
      </Card>

      {/* quick add: its own card, separate from the card above */}
      {!selected && quickAdd && (
        <Card>
          <h2>Quick Add Suki Customer</h2>
          {/* inputs and buttons in one row */}
          <div className="quick-row">
            <input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
            <input
              placeholder="Messenger name"
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
            />
            <Button onClick={addSuki}>Save</Button>
            <Button variant="danger" onClick={() => setQuickAdd(false)}>
              Cancel
            </Button>
          </div>
          {error && <p>{error}</p>}
        </Card>
      )}
    </>
  )
}
