import type { ReactNode } from 'react'

type Props = {
  title: ReactNode // bold, top left
  aside?: ReactNode // small text, top right
  className?: string
  children?: ReactNode // the second row (inputs, buttons)
}

// a small card with two tight rows, used instead of a table row on a phone
export default function CompactCard({ title, aside, className = '', children }: Props) {
  return (
    <div className={('compact-card ' + className).trim()}>
      <div className="compact-top">
        <strong>{title}</strong>
        {aside && <span>{aside}</span>}
      </div>
      {children && <div className="compact-body">{children}</div>}
    </div>
  )
}
