import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useCustomers } from '../lib/queries'
import CustomerForm from '../components/CustomerForm'
import type { CustomerValues } from '../components/CustomerForm'
import CustomerOrders from '../components/CustomerOrders'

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
      <h1>Customer Profiles</h1>
      {message && <p>{message}</p>}
      {customersQuery.isLoading && <p>Loading...</p>}

      <div className="box">
        <input
          placeholder="Search name, messenger name or address"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label>
          <input
            type="checkbox"
            checked={showHidden}
            onChange={(e) => setShowHidden(e.target.checked)}
          />
          Show hidden customers
        </label>
        <button onClick={() => setAdding(true)}>+ Add Customer</button>
      </div>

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
          <div key={c.id} className={'box' + (c.active ? '' : ' hidden-item')}>
            <h3>
              {c.full_name} {!c.active && '(hidden)'}
            </h3>
            <div>Messenger: {c.messenger_name ?? '-'}</div>
            <div>Address: {c.address ?? '-'}</div>
            <div>Contact: {c.contact ?? '-'}</div>
            <div>Delivery notes: {c.delivery_notes ?? '-'}</div>

            <button onClick={() => setEditingId(c.id)}>Edit</button>
            {c.active ? (
              <button onClick={() => setActive(c.id, false)}>Hide</button>
            ) : (
              <button onClick={() => setActive(c.id, true)}>Restore</button>
            )}
            <button onClick={() => setOpenOrdersId(openOrdersId === c.id ? null : c.id)}>
              {openOrdersId === c.id ? 'Hide Orders ▲' : 'Show Orders ▼'}
            </button>

            {openOrdersId === c.id && <CustomerOrders sukiId={c.id} />}
          </div>
        )
      )}
      {!customersQuery.isLoading && shown.length === 0 && <p>No customers found.</p>}
    </div>
  )
}
