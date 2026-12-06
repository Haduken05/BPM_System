import type { ChangeEvent, InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: string
  onChange: (value: string) => void
  max?: number // biggest number allowed (default 1000)
  decimals?: number // digits after the dot (default 2)
  suffix?: string // a label fixed inside the box on the right (for example "kg")
}

// the default input for quantities: looks like a text box (no up/down arrows),
// accepts only numbers and one dot, no extra zeros in front, and nothing above max
export default function NumberInput({ value, onChange, max = 1000, decimals = 2, suffix, className = '', ...rest }: Props) {
  function handle(e: ChangeEvent<HTMLInputElement>) {
    // keep only digits and dots
    let text = e.target.value.replace(/[^0-9.]/g, '')

    // only one dot, and a limited number of digits after it
    const dot = text.indexOf('.')
    if (dot !== -1) {
      text = text.slice(0, dot + 1) + text.slice(dot + 1).replace(/\./g, '').slice(0, decimals)
    }

    // no spam of zeros: "000" becomes "0", "0923" becomes "923" ("0.5" stays)
    text = text.replace(/^0+(?=\d)/, '')

    // too big: ignore this key
    if (Number(text) > max) return
    onChange(text)
  }

  const input = (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      className={`number-input ${suffix ? 'has-suffix ' : ''}${className}`.trim()}
      value={value}
      onChange={handle}
      {...rest}
    />
  )

  if (!suffix) return input

  // the label sits inside the box, on the right, and can not be typed over
  return (
    <span className="number-box">
      {input}
      <span className="number-suffix">{suffix}</span>
    </span>
  )
}
