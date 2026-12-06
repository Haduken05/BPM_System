import { veggieIcon } from '../lib/veggieIcon'
import Icon from './ui/Icon'
import type { IconName } from './ui/Icon'

type Props = {
  name: string
  selected: boolean
  onClick: () => void
  note?: string // a small line under the name (for example "hidden")
  icon?: IconName // another picture (for example "x" for the unselect card)
  disabled?: boolean
  className?: string
}

// a veggie as a small card: icon on top, name under it (press to choose it)
export default function VeggieTile({ name, selected, onClick, note, icon, disabled, className = '' }: Props) {
  return (
    <button
      type="button"
      className={('veggie-tile' + (selected ? ' selected' : '') + ' ' + className).trim()}
      disabled={disabled}
      aria-pressed={selected}
      onClick={onClick}
    >
      <Icon name={icon ?? veggieIcon(name)} size={36} />
      <span>{name}</span>
      {note && <small>{note}</small>}
    </button>
  )
}
