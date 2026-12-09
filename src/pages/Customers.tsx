import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useCustomers } from '../lib/queries'
import { formatPhone } from '../lib/phone'
import CustomerForm from '../components/CustomerForm'
import type { CustomerValues } from '../components/CustomerForm'
import CustomerOrders from '../components/CustomerOrders'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import CompactCard from '../components/ui/CompactCard'
import Modal from '../components/ui/Modal'
import RemoveCustomerModal from '../components/RemoveCustomerModal'
import PageSkeleton from '../components/ui/Skeleton'
import EmptyState from '../components/ui/EmptyState'
import HiddenButton from '../components/ui/HiddenButton'
import { useIsPhone } from '../lib/useIsPhone'
import SearchInput from '../components/ui/SearchInput'

export default function Customers() {
  const queryClient = useQueryClient()
  const phone = useIsPhone()
  const customersQuery = useCustomers()
  const customers = customersQuery.data ?? []

  const [search, setSearch] = useState('')
  const [showHidden, setShowHidden] = useState(false) // the checkbox on a wide screen
  const [dialog, setDialog] = useState(false) // the hidden customers pop-up on a phone
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [openOrdersId, setOpenOrdersId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState<{ id: string; full_name: string } | null>(null) // waiting for the reason
  const [blocked, setBlocked] = useState<{ name: string; codes: string[] } | null>(null) // has an order now

  // reload the list after a change
  function reload() {
    return queryClient.invalidateQueries()
  }

  // empty text becomes null in the database
  function clean(values: CustomerValues) {
    return {
      full_name: values.full_name.trim(),
      messenger_name: values.messenger_name.trim() || null,
      address: values.address.trim() || null,
      contact: values.contact.trim() || null,
      delivery_notes: values.delivery_notes.trim() || null,
    }
  }

  // add customer
  async function addCustomer(values: CustomerValues) {
    if (!supabase) return
    if (!values.full_name.trim()) {
      setError('Full name is required.')
      return
    }

    // warn if same name or messenger name already exists
    const name = values.full_name.trim().toLowerCase()
    const alias = values.messenger_name.trim().toLowerCase()
    const same = customers.find(
      (c) =>
        c.full_name.toLowerCase() === name ||
        (alias && c.messenger_name?.toLowerCase() === alias)
    )
    if (same && !confirm(same.full_name + ' already exists. Add anyway?')) return

    setError('')
    const { error } = await supabase.from('suki').insert(clean(values))
    if (error) {
      setError(error.message)
      return
    }
    setAdding(false)
    reload()
  }

  // save changes of a customer
  async function saveCustomer(id: string, values: CustomerValues) {
    if (!supabase) return
    if (!values.full_name.trim()) {
      setError('Full name is required.')
      return
    }
    setError('')
    const { error } = await supabase.from('suki').update(clean(values)).eq('id', id)
    if (error) {
      setError(error.message)
      return
    }
    setEditingId(null)
    reload()
  }

  // a customer with an order in the current cycle cannot be removed
  async function askRemove(c: { id: string; full_name: string }) {
    if (!supabase) return
    setError('')
    const { data, error } = await supabase
      .from('orders')
      .select('code, cycles!inner(status)')
      .eq('suki_id', c.id)
      .eq('cycles.status', 'open')
    if (error) setError(error.message)
    else if (data.length > 0) setBlocked({ name: c.full_name, codes: data.map((o) => o.code) })
    else setRemoving(c)
  }

  // remove (with the reason) or restore a customer
  async function setActive(id: string, active: boolean, reason: string | null = null) {
    if (!supabase) return
    setError('')
    const { error } = await supabase
      .from('suki')
      .update({ active, removed_reason: reason, removed_at: active ? null : new Date().toISOString() })
      .eq('id', id)
    if (error) setError(error.message)
    reload()
  }

  // search by name, messenger name or address
  const text = search.trim().toLowerCase()
  const shown = customers.filter((c) => {
    if (!c.active && (phone || !showHidden)) return false
    if (!text) return true
    return [c.full_name, c.messenger_name, c.address].some((f) =>
      f?.toLowerCase().includes(text)
    )
  })

  const message = error || customersQuery.error?.message
  const hidden = customers.filter((c) => !c.active)

  return (
    <div>
      {/* title on the left, the hidden customers option on the right (an eye button on a phone) */}
      <div className="title-row eye-title">
        <h1>Customer Profiles</h1>
        {phone ? (
          <HiddenButton label="Show Removed Customers" onClick={() => setDialog(true)} />
        ) : (
          <label>
            <input
              type="checkbox"
              checked={showHidden}
              onChange={(e) => setShowHidden(e.target.checked)}
            />
            Show Removed Customers
          </label>
        )}
      </div>

      <Modal open={phone && dialog} title="Removed Customers" onClose={() => setDialog(false)}>
        {hidden.length === 0 ? (
          <p className="hint">No removed customers.</p>
        ) : (
          <div className="compact-list">
            {hidden.map((c) => (
              <CompactCard key={c.id} className="removed-card" title={c.full_name}>
                <span>
                  {c.messenger_name ?? (c.contact ? formatPhone(c.contact) : '-')}
                  <small>Reason: {c.removed_reason ?? '-'}</small>
                </span>
                <Button onClick={() => setActive(c.id, true)}>Restore</Button>
              </CompactCard>
            ))}
          </div>
        )}
        <div className="modal-actions">
          <Button variant="danger" onClick={() => setDialog(false)}>
            Close
          </Button>
        </div>
      </Modal>
      {message && <p>{message}</p>}
      {customersQuery.isLoading && <PageSkeleton kind="list" />}

      {/* search takes the whole row, Add Customer on its right */}
      <Card className="search-row">
        <SearchInput
          placeholder="Search name, messenger name or address"
          value={search}
          onChange={setSearch}
        />
        <Button onClick={() => setAdding(true)}>+ Add Customer</Button>
      </Card>

      {adding && <CustomerForm onSave={addCustomer} onCancel={() => setAdding(false)} />}

      {/* customer list */}
      {shown.map((c) =>
        editingId === c.id ? (
          <CustomerForm
            key={c.id}
            initial={c}
            onSave={(values) => saveCustomer(c.id, values)}
            onCancel={() => setEditingId(null)}
          />
        ) : (
          <Card key={c.id} className={c.active ? '' : 'hidden-item'}>
            {/* name on the left, buttons on the right: Remove, Edit, Show Orders */}
            <div className="customer-head">
              <h3>
                {c.full_name} {!c.active && '(removed)'}
              </h3>
              <div className="customer-buttons">
                {c.active ? (
                  <Button variant="danger" onClick={() => askRemove(c)}>
                    Remove
                  </Button>
                ) : (
                  <Button onClick={() => setActive(c.id, true)}>Restore</Button>
                )}
                <Button variant="info" onClick={() => setEditingId(c.id)}>
                  Edit
                </Button>
                <Button onClick={() => setOpenOrdersId(openOrdersId === c.id ? null : c.id)}>
                  {openOrdersId === c.id ? 'Hide Orders ▲' : 'Show Orders ▼'}
                </Button>
              </div>
            </div>

            {!c.active && c.removed_reason && <p className="hint">Reason: {c.removed_reason}</p>}

            {/* details: box table, 2 x 2 */}
            <div className="customer-details">
              <div>
                <span className="label">Messenger</span>
                {c.messenger_name ?? '-'}
              </div>
              <div>
                <span className="label">Contact</span>
                {c.contact ? formatPhone(c.contact) : '-'}
              </div>
              <div>
                <span className="label">Address</span>
                {c.address ?? '-'}
              </div>
              <div>
                <span className="label">Delivery notes</span>
                <span className="keep-lines">{c.delivery_notes ?? '-'}</span>
              </div>
            </div>

            {openOrdersId === c.id && <CustomerOrders sukiId={c.id} />}
          </Card>
        )
      )}
      {removing && (
        <RemoveCustomerModal
          key={removing.id}
          name={removing.full_name}
          onCancel={() => setRemoving(null)}
          onConfirm={(reason) => {
            setActive(removing.id, false, reason)
            setRemoving(null)
          }}
        />
      )}

      <Modal open={!!blocked} title="Cannot remove yet" onClose={() => setBlocked(null)}>
        <p>
          <strong>{blocked?.name}</strong> has an order in the current cycle ({blocked?.codes.join(', ')}). You can
          remove them after this cycle is closed.
        </p>
        <div className="modal-actions">
          <Button onClick={() => setBlocked(null)}>OK</Button>
        </div>
      </Modal>

      {!customersQuery.isLoading && shown.length === 0 && (
        <EmptyState icon="search-x" title="No Customers Found">
          {customers.length === 0
            ? 'There are no customers yet. Press + Add Customer.'
            : phone
              ? 'Try a different search, or check the removed customers (eye button).'
              : 'Try a different search, or tick Show Removed Customers.'}
        </EmptyState>
      )}
    </div>
  )
}
