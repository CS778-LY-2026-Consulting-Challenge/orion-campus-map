import { UPDATE_CHOICES, type UpdateChoice, type UpdateStatus } from './updateChoices'

/** The update section of a facility card (#146). No sign-in is needed to update a state. */
export function StateUpdate({ status, onChoose, onRetry }: {
  status: UpdateStatus
  onChoose: (choice: UpdateChoice) => void
  /** Sends the failed save again, with the same request ID. */
  onRetry: () => void
}) {
  const saving = status.phase === 'saving'
  return (
    <section className="state-update" aria-labelledby="state-update-question">
      <h3 id="state-update-question">Is it working right now?</h3>
      <div className="state-update-choices">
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
