import type { HTMLAttributes, Ref } from 'react'

type Props = HTMLAttributes<HTMLDivElement> & { ref?: Ref<HTMLDivElement> }

// the one box design used everywhere (a Card inside a Card turns cream)
export default function Card({ className = '', ...rest }: Props) {
  return <div className={`box ${className}`.trim()} {...rest} />
}
