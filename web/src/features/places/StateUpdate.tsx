import { useState } from 'react'
import type { FacilityState } from '../../shared/types'
import { Icon } from '../../shared/brand'
import { UPDATE_CHOICES, type UpdateChoice, type UpdateStatus } from './updateChoices'

/** The update section of a facility card (#146). No sign-in is needed to update a state. */
export function StateUpdate({ status, current, onChoose, onRetry }: {
  current: FacilityState
  status: UpdateStatus
  onChoose: (choice: UpdateChoice) => void
  /** Sends the failed save again, with the same request ID. */
  onRetry: () => void
}) {
  const [changing, setChanging] = useState(false)
  const choice: UpdateChoice | null = current.presence === 'absent' ? 'absent' : current.presence === 'present' && current.condition !== 'unknown' ? current.condition : null
  const saving = status.phase === 'saving'
  // A report just saved from this card is not offered back for confirming:
  // the student has said it already. They can still change it.
  const justSaved = status.phase === 'saved' && !changing
  return (
    <section className="state-update" aria-labelledby="state-update-question">
      <h3 id="state-update-question" className={choice && !changing ? 'state-update-label-hidden' : undefined}>{choice ? 'Confirm or update this report' : 'Is it working right now?'}</h3>
      {choice && !changing && <div className="state-confirm-actions">
        {!justSaved && <button className="state-confirm" type="button" disabled={saving} onClick={() => onChoose(choice)}><Icon name="working" size={18} />Confirm status</button>}
        <button className="state-change" type="button" disabled={saving} onClick={() => setChanging(true)}>Update status</button>
      </div>}
      <div className="state-update-choices" hidden={choice !== null && !changing}>
        {UPDATE_CHOICES.map(({ choice, label }) => (
          <button key={choice} type="button" disabled={saving}
            aria-pressed={status.phase !== 'idle' && status.choice === choice}
            onClick={() => onChoose(choice)}>
            {label}
          </button>
        ))}
      </div>
      {/* Always in the page, so screen readers announce each change. */}
      <p role="status" className="state-update-status">
        {saving && 'Saving… The first save in a while can take up to a minute.'}
        {status.phase === 'saved' && 'Saved for everyone. Thanks!'}
      </p>
      {status.phase === 'failed' && (
        <div role="alert" className="state-update-failed">
          <p><strong>Not saved yet.</strong> Your choice is kept. {status.reason}</p>
          <button type="button" onClick={onRetry}>Retry</button>
        </div>
      )}
    </section>
  )
}
