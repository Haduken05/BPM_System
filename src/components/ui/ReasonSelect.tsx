import { useId, useState } from 'react'

type Props = {
  reasons: string[] // the common ones, "Other" is added by itself
  onChange: (reason: string) => void // '' while nothing is chosen or typed
}

// a dropdown of common reasons, "Other" opens a box to type one
export default function ReasonSelect({ reasons, onChange }: Props) {
  const id = useId()
  const [choice, setChoice] = useState('')
  const [other, setOther] = useState('')

  return (
    <div className="remove-reason">
      <label htmlFor={id}>Reason</label>
      <select
        id={id}
        value={choice}
        onChange={(e) => {
          setChoice(e.target.value)
          onChange(e.target.value === 'other' ? other.trim() : e.target.value)
        }}
      >
        <option value="">Choose a reason</option>
        {reasons.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
        <option value="other">Other</option>
      </select>
      {choice === 'other' && (
        <textarea
          rows={3}
          placeholder="Type the reason"
          aria-label="Other reason"
          maxLength={200}
          value={other}
          onChange={(e) => {
            setOther(e.target.value)
            onChange(e.target.value.trim())
          }}
        />
      )}
    </div>
  )
}
