import { useState } from 'react'
import type { Suki } from '../types'
import { formatPhone, phoneDigits } from '../lib/phone'
import Button from './ui/Button'
import PhoneInput from './ui/PhoneInput'

export type CustomerValues = {
  full_name: string
  messenger_name: string
  address: string
  contact: string
  delivery_notes: string
}

type Props = {
  initial?: Suki
  onSave: (values: CustomerValues) => void
  onCancel: () => void
}

// form used for both add and edit
export default function CustomerForm({ initial, onSave, onCancel }: Props) {
  const savedContact = formatPhone(initial?.contact ?? '')
  const [error, setError] = useState('')
  const [values, setValues] = useState<CustomerValues>({
    full_name: initial?.full_name ?? '',
    messenger_name: initial?.messenger_name ?? '',
    address: initial?.address ?? '',
    contact: savedContact,
    delivery_notes: initial?.delivery_notes ?? '',
  })

  // update one field
  function change(field: keyof CustomerValues, value: string) {
    setValues({ ...values, [field]: value })
  }

  // a new or changed number must be complete (it can also be left empty)
  function save() {
    const changed = values.contact !== savedContact
    if (changed && values.contact && phoneDigits(values.contact).length !== 11) {
      setError('The contact number needs 11 digits, like 0968-234-5672.')
      return
    }
    setError('')
    onSave(values)
  }

  return (
    <div className="box">
      <h3>{initial ? 'Edit Customer' : 'New Customer'}</h3>
      {/* wide screen: 2 boxes per line */}
      <div className="customer-fields">
        <div>
          <label>Full Name</label>
          <br />
          <input placeholder="Eren Yigger" value={values.full_name} onChange={(e) => change('full_name', e.target.value)} />
        </div>
        <div>
          <label>Messenger Name</label>
          <br />
          <input
            placeholder="Ereeeen"
            value={values.messenger_name}
            onChange={(e) => change('messenger_name', e.target.value)}
          />
        </div>
        <div>
          <label>Address (Condo / Unit / Landmark)</label>
          <br />
          <input
            placeholder="101 Shiganshina District, Paradis Island"
            value={values.address}
            onChange={(e) => change('address', e.target.value)} />
        </div>
        <div>
          <label>Contact</label>
          <br />
          <PhoneInput value={values.contact} onChange={(value) => change('contact', value)} />
        </div>
        <div>
          <label>Delivery Notes</label>
          <br />
          <textarea
            rows={3}
            placeholder="e.g. I want it Fresh"
            value={values.delivery_notes}
            onChange={(e) => change('delivery_notes', e.target.value)}
          />
        </div>
      </div>
      {error && <p className="warning">{error}</p>}
      {/* on the right: Cancel, then Save */}
      <div className="modal-actions">
        <Button variant="danger" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={save}>Save</Button>
      </div>
    </div>
  )
}
