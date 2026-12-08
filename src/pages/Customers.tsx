import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useCustomers } from '../lib/queries'
import CustomerForm from '../components/CustomerForm'
import type { CustomerValues } from '../components/CustomerForm'
import CustomerOrders from '../components/CustomerOrders'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import ConfirmModal from '../components/ui/ConfirmModal'
import PageSkeleton from '../components/ui/Skeleton'
import EmptyState from '../components/ui/EmptyState'

export default function Customers() {
  const queryClient = useQueryClient()
  const customersQuery = useCustomers()
  const customers = customersQuery.data ?? []

  const [search, setSearch] = useState('')
  const [showHidden, setShowHidden] = useState(false)
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [openOrdersId, setOpenOrdersId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [hiding, setHiding] = useState<{ id: string; full_name: string } | null>(null) // waiting for the confirmation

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

  // hide or restore a customer
  async function setActive(id: string, active: boolean) {
    if (!supabase) return
    await supabase.from('suki').update({ active }).eq('id', id)
    reload()
  }

  // search by name, messenger name or address
  const text = search.trim().toLowerCase()
  const shown = customers.filter((c) => {
    if (!c.active && !showHidden) return false
    if (!text) return true
    return [c.full_name, c.messenger_name, c.address].some((f) =>
      f?.toLowerCase().includes(text)
    )
  })

  const message = error || customersQuery.error?.message

  return (
    <div>
      {/* title on the left, Show Hidden Customers on the right */}
      <div className="title-row">
        <h1>Customer Profiles</h1>
        <label>
          <input
            type="checkbox"
            checked={showHidden}
            onChange={(e) => setShowHidden(e.target.checked)}
          />
          Show Hidden Customers
        </label>
      </div>
      {message && <p>{message}</p>}
      {customersQuery.isLoading && <PageSkeleton kind="list" />}

      {/* search takes the whole row, Add Customer on its right */}
      <Card className="search-row">
        <input
          placeholder="Search name, messenger name or address"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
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
            {/* name on the left, buttons on the right: Hide, Edit, Show Orders */}
            <div className="customer-head">
              <h3>
                {c.full_name} {!c.active && '(hidden)'}
              </h3>
              <div className="customer-buttons">
                {c.active ? (
                  <Button variant="danger" onClick={() => setHiding(c)}>
                    Hide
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

            {/* details: box table, 2 x 2 */}
            <div className="customer-details">
              <div>
                <span className="label">Messenger</span>
                {c.messenger_name ?? '-'}
              </div>
              <div>
                <span className="label">Contact</span>
                {c.contact ?? '-'}
              </div>
              <div>
                <span className="label">Address</span>
                {c.address ?? '-'}
              </div>
              <div>
                <span className="label">Delivery notes</span>
                {c.delivery_notes ?? '-'}
              </div>
            </div>

            {openOrdersId === c.id && <CustomerOrders sukiId={c.id} />}
          </Card>
        )
      )}
      <ConfirmModal
        open={!!hiding}
        title="Hide this customer?"
        confirmLabel="Yes, hide"
        requireCode
        onCancel={() => setHiding(null)}
        onConfirm={() => {
          if (hiding) setActive(hiding.id, false)
          setHiding(null)
        }}
      >
        <p>
          Hide <strong>{hiding?.full_name}</strong>? Their old orders are kept, and you can restore them later.
        </p>
      </ConfirmModal>

      {!customersQuery.isLoading && shown.length === 0 && (
        <EmptyState icon="search-x" title="No Customers Found">
          {customers.length === 0
            ? 'There are no customers yet. Press + Add Customer.'
            : 'Try a different search, or tick Show Hidden Customers.'}
        </EmptyState>
      )}
    </div>
  )
}
