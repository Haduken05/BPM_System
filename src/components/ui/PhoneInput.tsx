import { dashPhone, phoneDigits } from '../../lib/phone'

type Props = {
  value: string
  onChange: (value: string) => void
}

// box for a mobile number: only numbers, starts with 09, dashes are added by itself
export default function PhoneInput({ value, onChange }: Props) {
  return (
    <input
      type="tel"
      inputMode="numeric"
      autoComplete="off"
      placeholder="09xx-xxx-xxxx"
      value={value}
      onChange={(e) => onChange(dashPhone(phoneDigits(e.target.value)))}
    />
  )
}
