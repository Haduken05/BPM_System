import { amountText } from '../lib/format'
import Tooltip from './ui/Tooltip'

// an amount as one value (20kg), with a tip that shows how it is made (20 x 1kg)
export default function Amount({ qty, unit }: { qty: number; unit: string }) {
  const text = amountText(qty, unit)
  // a unit without a number (like bundle) has nothing to explain
  if (Number.isNaN(parseFloat(unit))) return <>{text}</>
  return (
    <Tooltip content={<div className="tip-title">{qty + ' x ' + unit}</div>}>
      <span className="amount-tip">{text}</span>
    </Tooltip>
  )
}
