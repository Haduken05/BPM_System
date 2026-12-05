import { useState } from 'react'
import type { Suki } from '../types'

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
  const [values, setValues] = useState<CustomerValues>({
    full_name: initial?.full_name ?? '',
    messenger_name: initial?.messenger_name ?? '',
    address: initial?.address ?? '',
    contact: initial?.contact ?? '',
    delivery_notes: initial?.delivery_notes ?? '',
  })

  // update one field
  function change(field: keyof CustomerValues, value: string) {
    setValues({ ...values, [field]: value })
  }

  return (
    <div className="box">
      <h3>{initial ? 'Edit Customer' : 'New Customer'}</h3>
      <div>
        <label>Full Name</label>
        <br />
        <input value={values.full_name} onChange={(e) => change('full_name', e.target.value)} />
      </div>
      <div>
        <label>Messenger Name</label>
        <br />
        <input
          value={values.messenger_name}
          onChange={(e) => change('messenger_name', e.target.value)}
        />
      </div>
      <div>
        <label>Address (Condo / Unit / Landmark)</label>
        <br />
        <input value={values.address} onChange={(e) => change('address', e.target.value)} />
      </div>
      <div>
        <label>Contact</label>
        <br />
        <input value={values.contact} onChange={(e) => change('contact', e.target.value)} />
      </div>
      <div>
        <label>Delivery Notes</label>
        <br />
        <input
          value={values.delivery_notes}
          onChange={(e) => change('delivery_notes', e.target.value)}
        />
      </div>
      <button onClick={() => onSave(values)}>Save</button>
      <button onClick={onCancel}>Cancel</button>
    </div>
  )
}
