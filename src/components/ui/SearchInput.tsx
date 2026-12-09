import type { InputHTMLAttributes } from 'react'

// letters and spaces only (no numbers or symbols), also when pasted
export const lettersOnly = (text: string) => text.replace(/[^\p{L} ]/gu, '')

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  value: string
  onChange: (value: string) => void
}

// a search box that only accepts letters
export default function SearchInput({ onChange, ...rest }: Props) {
  return <input inputMode="text" autoComplete="off" {...rest} onChange={(e) => onChange(lettersOnly(e.target.value))} />
}
