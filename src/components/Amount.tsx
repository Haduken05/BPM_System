import { amountText, unitLabel, unitName } from '../lib/format'
import Tooltip from './ui/Tooltip'

// an amount as one value (20kg), with a tip that shows how it is made (20 x 1kg)
export default function Amount({ qty, unit }: { qty: number; unit: string }) {
  const text = amountText(qty, unit)
  // only weights have a sum to explain (pieces, packs and bundles do not)
  if (Number.isNaN(parseFloat(unit)) || unitName(unit) !== 'kg') return <>{text}</>
  return (
    <Tooltip content={<div className="tip-title">{qty + ' x ' + unitLabel(unit)}</div>}>
      <span className="amount-tip">{text}</span>
    </Tooltip>
  )
}
