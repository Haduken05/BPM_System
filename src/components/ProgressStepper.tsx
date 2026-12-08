import { useState } from 'react'
import { STEP_NAMES, stepAround } from '../lib/status'
import Card from './ui/Card'
import ConfirmModal from './ui/ConfirmModal'
import IconButton from './ui/IconButton'

type Props = {
  code: string // order code, shown in the question
  status: string
  hasWeights: boolean // every item has a packed weight (the arrow to Packed waits for this)
  hasSavedWeights: boolean // at least one packed weight is saved
  onChange: (status: string) => void
}

// the progress of an order as a card with an arrow on each side
// right arrow = next step, left arrow = back one step (asks first)
export default function ProgressStepper({ code, status, hasWeights, hasSavedWeights, onChange }: Props) {
  const [asking, setAsking] = useState(false)
  const { prev, next } = stepAround(status)

  // going back from Sourcing to Order Confirmed erases the packed weights
  const erasesWeights = status === 'sourcing' && hasSavedWeights

  // "Packed" is reached by saving a weight for every item, so the arrow waits for them
  const needsWeights = next === 'packed' && !hasWeights
  const nextLabel = next
    ? needsWeights
      ? 'Weigh every item first (the order moves to Packed by itself)'
      : 'Next: ' + STEP_NAMES[next]
    : 'This is the last step'

  return (
    <div className="stepper">
      <IconButton
        icon="arrow-left"
        label={prev ? 'Back to ' + STEP_NAMES[prev] : 'This is the first step'}
        disabled={!prev}
        onClick={() => setAsking(true)}
      />

      <Card className={'stepper-card status-' + status}>
        <strong>{STEP_NAMES[status] ?? status}</strong>
        <span className="hint">{next ? 'Next: ' + STEP_NAMES[next] : 'Done'}</span>
      </Card>

      <IconButton
        icon="arrow-right"
        label={nextLabel}
        disabled={!next || needsWeights}
        onClick={() => next && onChange(next)}
      />

      <ConfirmModal
        open={asking}
        title="Go back one step?"
        confirmLabel="Yes, go back"
        requireCode={erasesWeights} // only when something gets erased
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false)
          if (prev) onChange(prev)
        }}
      >
        <p>
          Move <strong>{code}</strong> back from <strong>{STEP_NAMES[status]}</strong> to{' '}
          <strong>{prev ? STEP_NAMES[prev] : ''}</strong>?
        </p>
        {erasesWeights && (
          <p className="warning">
            <strong>The packed weights of this order will be reset</strong> (erased). You will have to
            weigh the items again.
          </p>
        )}
        <p className="hint">The customer's tracking page will show the earlier step again.</p>
      </ConfirmModal>
    </div>
  )
}
