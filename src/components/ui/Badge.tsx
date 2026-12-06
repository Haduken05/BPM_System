import type { ReactNode } from 'react'

type Props = {
  // color name: fresh, prioritize, near, expired, pahabol, status-packed, ...
  kind?: string
  children: ReactNode
}

// small colored label
export default function Badge({ kind = '', children }: Props) {
  return <span className={`badge ${kind}`.trim()}>{children}</span>
}
