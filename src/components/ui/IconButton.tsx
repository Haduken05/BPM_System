import type { ButtonHTMLAttributes } from 'react'
import Button from './Button'
import Icon from './Icon'
import type { IconName } from './Icon'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  icon: IconName
  label: string // the words for screen readers and the hover tip
}

// small square button with only a picture on it
export default function IconButton({ icon, label, className = '', ...rest }: Props) {
  return (
    <Button variant="outline" className={`icon-btn ${className}`.trim()} aria-label={label} title={label} {...rest}>
      <Icon name={icon} size={22} />
    </Button>
  )
}
