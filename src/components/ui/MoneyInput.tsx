import type { ChangeEvent, InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: string // the number as plain text, no commas ("1500.5")
  onChange: (value: string) => void
  max?: number // biggest amount allowed (default 100,000,000)
  suffix?: string // a label fixed inside the box on the right (for example "per 1 kg")
}

// "1500000" becomes "1,500,000" (the part after the dot stays as typed)
function withCommas(text: string) {
  const [whole, decimals] = text.split('.')
  const commas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return decimals === undefined ? commas : commas + '.' + decimals
}

// the input for money: a text box (no arrows) with a fixed peso sign on the left,
// commas while typing, numbers and one dot only, 2 digits after the dot
export default function MoneyInput({ value, onChange, max = 100000000, suffix, className = '', ...rest }: Props) {
  function handle(e: ChangeEvent<HTMLInputElement>) {
    // keep only digits and dots (the commas we added are dropped here)
    let text = e.target.value.replace(/[^0-9.]/g, '')

    // only one dot, and 2 digits after it
    const dot = text.indexOf('.')
    if (dot !== -1) {
      text = text.slice(0, dot + 1) + text.slice(dot + 1).replace(/\./g, '').slice(0, 2)
    }

    // no spam of zeros: "000" becomes "0", "0923" becomes "923" ("0.5" stays)
    text = text.replace(/^0+(?=\d)/, '')

    // too big: ignore this key
    if (Number(text) > max) return
    onChange(text)
  }

  return (
    <span className="number-box money-box">
      <span className="number-prefix">₱</span>
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className={`number-input money-input ${suffix ? 'has-suffix ' : ''}${className}`.trim()}
        value={withCommas(value)}
        onChange={handle}
        {...rest}
      />
      {suffix && <span className="number-suffix">{suffix}</span>}
    </span>
  )
}
