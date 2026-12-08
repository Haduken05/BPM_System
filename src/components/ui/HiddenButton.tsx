import IconButton from './IconButton'
import Tooltip from './Tooltip'

type Props = {
  label: string // for example "Show Hidden Customers"
  onClick: () => void
}

// the red eye beside a page title (phone): opens the hidden items, press and hold shows the label
export default function HiddenButton({ label, onClick }: Props) {
  return (
    <Tooltip onButton content={<div className="tip-title">{label}</div>}>
      <IconButton
        icon="eye"
        label={label}
        title={undefined} // our own tooltip, not the browser's
        className="eye-red"
        onClick={onClick}
      />
    </Tooltip>
  )
}
