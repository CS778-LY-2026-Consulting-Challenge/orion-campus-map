import { useState } from 'react'
import { ApiError, newRequestId } from '../../api/facilities'
import { Icon } from '../../shared/brand'

type Removal =
  | { phase: 'closed' | 'asking' }
  | { phase: 'saving'; requestId: string }
  /** The request ID is kept, so Retry sends the same removal and the server saves it once. */
  | { phase: 'failed'; requestId: string; reason: string }

/**
 * Fixing a facility recorded wrongly (#261): move it, or remove one added by
 * mistake. Both are saved for everyone, and the team can undo them (#148).
 * Once removed, the facility leaves the list and its card closes.
 */
export function FacilityCorrections({ name, onMove, onRemove }: {
  name: string
  onMove: () => void
  onRemove: (requestId: string) => Promise<void>
}) {
  const [removal, setRemoval] = useState<Removal>({ phase: 'closed' })
  const saving = removal.phase === 'saving'

  const remove = async (requestId: string) => {
    setRemoval({ phase: 'saving', requestId })
    try {
      await onRemove(requestId)
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setRemoval({ phase: 'failed', requestId, reason: error.kind === 'offline' ? 'Check your connection and try again.' : error.message })
    }
  }

  return (
    <section className="place-corrections" aria-labelledby="place-corrections-heading">
      <h3 id="place-corrections-heading">Something wrong?</h3>
      {removal.phase === 'closed' ? (
        <div className="place-corrections-actions">
          <button type="button" onClick={onMove}><Icon name="present" size={17} />Move</button>
          <button type="button" className="place-remove" onClick={() => setRemoval({ phase: 'asking' })}><Icon name="absent" size={17} />Remove</button>
        </div>
      ) : (
        <div className="place-remove-confirm">
          <p><strong>Remove {name} for everyone?</strong> Only for something added by mistake. If it is just missing today, answer Not there instead.</p>
          {/* Always in the page, so screen readers announce each change. */}
          <p role="status" className="place-remove-status">{saving && 'Removing…'}</p>
          {removal.phase === 'failed' && <p role="alert" className="place-remove-failed"><strong>Not removed yet.</strong> {removal.reason}</p>}
          <div className="place-corrections-actions">
            <button type="button" disabled={saving} onClick={() => setRemoval({ phase: 'closed' })}>Keep it</button>
            <button type="button" className="place-remove" disabled={saving}
              onClick={() => void remove(removal.phase === 'failed' ? removal.requestId : newRequestId())}>
              {removal.phase === 'failed' ? 'Retry' : 'Remove'}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
