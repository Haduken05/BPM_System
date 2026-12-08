import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useAllVeggies } from '../lib/queries'
import { useIsPhone } from '../lib/useIsPhone'
import VeggiePanel from '../components/VeggiePanel'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import IconButton from '../components/ui/IconButton'
import Modal from '../components/ui/Modal'
import Tooltip from '../components/ui/Tooltip'
import PageSkeleton from '../components/ui/Skeleton'
import VeggieTile from '../components/VeggieTile'

export default function VegetablesSettings() {
  const queryClient = useQueryClient()
  const veggiesQuery = useAllVeggies()
  const veggies = veggiesQuery.data ?? []

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [error, setError] = useState('')
  const [showHidden, setShowHidden] = useState(false)
  const [search, setSearch] = useState('')
  const phone = useIsPhone()
  const [dialog, setDialog] = useState(false) // phone: the hidden veggies pop-up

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
  // the search looks at the veggie name
  const text = search.trim().toLowerCase()
  const found = veggies.filter((v) => !text || v.name.toLowerCase().includes(text))
  const activeList = found.filter((v) => v.active)
  const hiddenList = showHidden && !phone ? found.filter((v) => !v.active) : []
  const allHidden = veggies.filter((v) => !v.active) // for the phone pop-up
  const selected = veggies.find((v) => v.id === selectedId)
  const message = error || veggiesQuery.error?.message

  return (
    <div>
      {/* title on the left, the hidden veggies option on the right (an icon button on a phone) */}
      <div className="title-row veggie-title">
        <h1>Vegetables Settings</h1>
        {phone ? (
          <Tooltip onButton content={<div className="tip-title">Show Hidden Veggies</div>}>
            <IconButton
              icon="eye"
              label="Show hidden veggies"
              title={undefined} // our own tooltip, not the browser's
              className="eye-red"
              onClick={() => setDialog(true)}
            />
          </Tooltip>
        ) : (
          <label>
            <input
              type="checkbox"
              checked={showHidden}
              onChange={(e) => {
                setShowHidden(e.target.checked)
                // unticking also closes a hidden veggie that was open
                if (!e.target.checked && selected && !selected.active) setSelectedId(null)
              }}
            />
            Show Hidden Veggies
          </label>
        )}
      </div>

      <Modal open={phone && dialog} title="Hidden Veggies" onClose={() => setDialog(false)}>
        {allHidden.length === 0 ? (
          <p className="hint">No hidden veggies.</p>
        ) : (
          <>
            <p className="hint">Tap a veggie to open it, then you can restore it.</p>
            <div className="dialog-veggies">
              {allHidden.map((v) => (
                <VeggieTile
                  key={v.id}
                  name={v.name}
                  selected={false}
                  onClick={() => {
                    setSelectedId(v.id)
                    setAdding(false)
                    setDialog(false)
                  }}
                />
              ))}
            </div>
          </>
        )}
        <div className="modal-actions">
          <Button variant="danger" onClick={() => setDialog(false)}>
            Close
          </Button>
        </div>
      </Modal>
      {message && <p>{message}</p>}
      {veggiesQuery.isLoading && <PageSkeleton kind="tiles" />}

      {/* search (not shown while a veggie is chosen) */}
      {!selected && (
        <div className="harvest-search">
          <input placeholder="Search veggie" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Button variant="danger" disabled={!search} onClick={() => setSearch('')}>
            Clear
          </Button>
        </div>
      )}

      {/* veggie cards (same icon cards as the Harvest Log) */}
      <div className={'settings-veggies' + (selected ? ' picked' : '')}>
        {/* a veggie is chosen: only it stays, with the Unselect card */}
        {(selected ? [selected] : activeList).map((v) => (
          <VeggieTile
            key={v.id}
            name={v.name}
            note={v.active ? undefined : 'hidden'}
            className={v.active ? '' : 'hidden-item'}
            selected={v.id === selectedId}
            onClick={() => setSelectedId(v.id)}
          />
        ))}

        {/* add new veggie card (a form card opens under the grid) */}
        {!selected && (
          <VeggieTile
            className="add-tile"
            icon="plus"
            name="Add New Veggie"
            selected={adding}
            onClick={() => setAdding(true)}
          />
        )}

        {/* unselect card: closes the settings of the chosen veggie
            (on a phone it only shows after a veggie is chosen) */}
        {(!phone || selected) && (
          <VeggieTile
            className="unselect"
            icon="x"
            name="Unselect"
            selected={false}
            onClick={() => {
              setSelectedId(null)
              setAdding(false) // also unselects Add New Veggie
              setNewName('')
            }}
          />
        )}
      </div>

      {text && !selected && found.length === 0 && (
        <EmptyState compact icon="search-x" title="No Veggies Found">
          Try a different name.
        </EmptyState>
      )}

      {/* hidden veggies: under a dashed line (not shown while a veggie is chosen) */}
      {showHidden && !phone && !selected && (
        <div className="hidden-section">
          {hiddenList.length === 0 && <p className="hint">No hidden veggies.</p>}
          <div className="settings-veggies">
            {hiddenList.map((v) => (
              <VeggieTile
                key={v.id}
                name={v.name}
                note="hidden"
                className="hidden-item"
                selected={false}
                onClick={() => setSelectedId(v.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* the card for a new veggie: name, Add and Cancel in one row */}
      {adding && !selected && (
        <Card className="add-veggie-card">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addVeggie()}
            placeholder="Veggie name"
            autoFocus
          />
          <Button disabled={!newName.trim()} onClick={addVeggie}>
            Add
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setAdding(false)
              setNewName('')
            }}
          >
            Cancel
          </Button>
        </Card>
      )}

      {/* settings of the clicked veggie */}
      {selected && (
        <VeggiePanel key={selected.id} veggie={selected} onClose={() => setSelectedId(null)} />
      )}

    </div>
  )
}
