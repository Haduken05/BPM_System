import { useRef } from 'react'
import type { KeyboardEvent } from 'react'

type Props = {
  value: string[] // one letter per box ('' = empty)
  onChange: (value: string[]) => void
  label: string // read by screen readers
  disabled?: boolean
}

// separate boxes for a code, like an OTP: typing jumps to the next box
export default function CodeInput({ value, onChange, label, disabled }: Props) {
  const boxes = useRef<(HTMLInputElement | null)[]>([])
  const focus = (n: number) => boxes.current[n]?.focus()

  // put one letter (or '') in a box
  function put(n: number, letter: string) {
    onChange(value.map((old, i) => (i === n ? letter : old)))
  }

  function type(n: number, text: string) {
    const letter = text.replace(/[^a-z0-9]/gi, '').slice(-1).toUpperCase()
    put(n, letter)
    if (letter) focus(n + 1)
  }

  // backspace on an empty box goes back, the arrows move
  function keyDown(n: number, e: KeyboardEvent) {
    if (e.key === 'Backspace' && !value[n] && n > 0) {
      e.preventDefault()
      put(n - 1, '')
      focus(n - 1)
    }
    if (e.key === 'ArrowLeft') focus(n - 1)
    if (e.key === 'ArrowRight') focus(n + 1)
  }

  return (
    <div className="code-input" role="group" aria-label={label}>
      {value.map((letter, n) => (
        <input
          key={n}
          ref={(el) => {
            boxes.current[n] = el
          }}
          value={letter}
          autoFocus={n === 0 && !disabled}
          disabled={disabled}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-label={label + ', box ' + (n + 1)}
          onChange={(e) => type(n, e.target.value)}
          onKeyDown={(e) => keyDown(n, e)}
          onFocus={(e) => e.target.select()} // typing replaces what is there
          onPaste={(e) => e.preventDefault()} // it has to be typed
        />
      ))}
    </div>
  )
}
