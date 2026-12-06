import Button from './Button'
import Icon from './Icon'
import type { IconName } from './Icon'

type Props = {
  label: string
  pressed: boolean // on = green with the "on" icon, off = red with the "off" icon
  onChange: (pressed: boolean) => void
  onIcon?: IconName
  offIcon?: IconName
  disabled?: boolean
}

// an on / off button, for example a filter. Green when on, red when off.
export default function ToggleButton({ label, pressed, onChange, onIcon = 'eye', offIcon = 'eye-off', disabled = false }: Props) {
  return (
    <Button
      variant="outline"
      className={'toggle ' + (pressed ? 'on' : 'off')}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={() => onChange(!pressed)}
    >
      <Icon name={pressed ? onIcon : offIcon} />
      {label}
    </Button>
  )
}
