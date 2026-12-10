import { isKgTyping } from '../../lib/format'
import type { InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: string
  onChange: (value: string) => void
  suffix?: string // a label fixed inside the box on the right (kg)
  decimals?: boolean // also allow a decimal like 1.2 (real scale readings)
}

// a box for kilos: whole numbers and fractions, no decimal point.
// Type 4, 1/2 or 4 3/4 (only 1/4, 1/2 and 3/4 are allowed). With decimals on, 1.2 is fine too.
export default function KgInput({ value, onChange, suffix, decimals = false, className = '', ...rest }: Props) {
  const allowed = (t: string) => isKgTyping(t) || (decimals && /^\d{0,4}(\.\d{0,2})?$/.test(t))
  return (
    <span className="number-box">
      <input
        type="text"
        inputMode="text"
        autoComplete="off"
        className={`number-input has-suffix ${className}`.trim()}
        value={value}
        onChange={(e) => allowed(e.target.value) && onChange(e.target.value)}
        {...rest}
      />
      {suffix && <span className="number-suffix">{suffix}</span>}
    </span>
  )
}
