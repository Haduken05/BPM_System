import { useState } from 'react'
import type { InputHTMLAttributes } from 'react'
import Icon from './Icon'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>

// a password box with an eye button inside, to see what is typed
export default function PasswordInput(props: Props) {
  const [show, setShow] = useState(false)

  return (
    <span className="password-input">
      <input {...props} type={show ? 'text' : 'password'} autoCapitalize="none" spellCheck={false} />
      <button
        type="button"
        className="eye-btn"
        tabIndex={-1} // Tab goes from the password straight to Log in
        aria-label={show ? 'Hide password' : 'Show password'}
        aria-pressed={show}
        onClick={() => setShow(!show)}
      >
        <Icon name={show ? 'eye-off' : 'eye'} size={20} />
      </button>
    </span>
  )
}
