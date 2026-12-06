import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  // primary = filled green, outline = white with green text (small actions), danger = filled red (cancel, delete), info = filled blue (edit)
  variant?: 'primary' | 'outline' | 'danger' | 'info'
}

// the one button design used everywhere
export default function Button({ variant = 'primary', className = '', ...rest }: Props) {
  return <button className={`btn btn-${variant} ${className}`.trim()} {...rest} />
}
