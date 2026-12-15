import { useEffect, useRef, useState } from 'react'
import { ApiError, decideChange } from '../../api/facilities'
import type { BuildingData, WaitingChange } from '../../shared/types'
import { describeLocation } from '../add/location'
import { reportSummary, updatedLabel } from '../places/updateChoices'
import { useNow } from '../places/useNow'
import { changeRows, changeTitles, rejectionWarning } from './describeChange'
import { teamErrorMessage } from './updateDescriptions'
import type { TeamCheck } from './useTeamCheck'

type Props = { building: BuildingData; team: TeamCheck }

/**
 * The changes waiting for the team's check (#306), the longest waiting first.
 * Approving can be undone, so it is one tap; rejecting can delete a student's
 * text for good, so it asks once more.
 */
export function WaitingChanges({ building, team }: Props) {
  const now = useNow()
  const [rejecting, setRejecting] = useState<string | null>(null)
  const [deciding, setDeciding] = useState(false)
  const [notice, setNotice] = useState<{ text: string; failed: boolean } | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const confirmButton = useRef<HTMLButtonElement>(null)
  // Reject and its question replace each other, so focus follows the one that appears.
  const focusAfterQuestion = useRef<string | null>(null)
  useEffect(() => {
    if (rejecting) confirmButton.current?.focus()
    else if (focusAfterQuestion.current) listRef.current?.querySelector<HTMLElement>(`[data-reject="${CSS.escape(focusAfterQuestion.current)}"]`)?.focus()
    focusAfterQuestion.current = null
  }, [rejecting])
  const keepWaiting = (id: string) => {
    focusAfterQuestion.current = id
    setRejecting(null)
  }

  const decide = async (change: WaitingChange, decision: 'approve' | 'reject') => {
    // A decision belongs to the session it was made in: after Lock, its answer changes nothing here.
    const session = team.session()
    if (session === null) return
    setDeciding(true)
    setNotice(null)
    try {
      await decideChange(change, decision, session.passphrase)
      if (!session.lasts()) return
      team.forget(change.id)
      setNotice({ text: `${decision === 'approve' ? 'Approved' : 'Rejected'}: ${changeTitles[change.kind].toLowerCase()}, ${change.facility.name}.`, failed: false })
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      if (!session.lasts()) return
      if (error.status === 401) {
        team.lock(teamErrorMessage(error))
        return
      }
      setNotice({ text: teamErrorMessage(error), failed: true })
    } finally {
      setDeciding(false)
    }
    setRejecting(null)
    heading.current?.focus()
    // Also after a refusal: someone else decided, or the facility changed.
    await team.reload()
  }

  const { waiting } = team
  if (waiting.phase === 'loading') return <p role="status">Loading changes…</p>
  if (waiting.phase === 'failed') return <p role="alert" className="team-error">{waiting.message} <button type="button" onClick={() => void team.reload()}>Retry</button></p>

  const count = waiting.changes.length
  return (
    <div onKeyDown={(event) => {
      // Esc first leaves the question about one change, then the screen (handled by the app).
      if (event.key === 'Escape' && rejecting) {
        event.stopPropagation()
        keepWaiting(rejecting)
      }
    }}>
      <h2 ref={heading} tabIndex={-1} className="team-count" aria-live="polite">
        {count === 0 ? 'Nothing is waiting for a check' : `${count} ${count === 1 ? 'change' : 'changes'} waiting for a check`}
      </h2>
      <p role="status" className={notice?.failed ? 'team-error' : 'team-notice'}>{notice?.text}</p>
      {count > 0 && <ol ref={listRef} className="team-update-list" aria-label="Changes waiting for a check, longest waiting first">
        {waiting.changes.map((change) => {
          const { facility, kind } = change
          const what = `${changeTitles[kind].toLowerCase()}, ${facility.name}`
          return <li key={change.id}>
            <div className="team-update-text">
              <span className="team-change-kind">{changeTitles[kind]}</span>
              <strong>{facility.name}{facility.quantity > 1 && ` ×${facility.quantity}`}</strong>
              <span>{describeLocation(building, facility)}</span>
              {kind !== 'edited' && <span>{facility.details && `${facility.details} · `}{reportSummary(facility).headline}</span>}
              {kind !== 'added' && facility.unconfirmed && <span>This facility is itself Unconfirmed.</span>}
              <small>Sent <time dateTime={change.at}>{updatedLabel(change.at, now)}</time></small>
            </div>
            {kind === 'edited' && <dl className="team-change-rows">
              {changeRows(change, building).map(({ label, from, to }) => <div key={label}>
                <dt>{label}</dt>
                <dd><small>Now</small>{from}</dd>
                <dd className="team-change-new"><small>New</small>{to}</dd>
              </div>)}
            </dl>}
            {rejecting === change.id ? <div className="team-confirm" role="group" aria-label={`Reject ${what}?`}>
              <p>{rejectionWarning(change)}</p>
              <button ref={confirmButton} type="button" className="team-confirm-undo" disabled={deciding} onClick={() => void decide(change, 'reject')}>
                {deciding ? 'Rejecting…' : 'Reject'}
              </button>
              <button type="button" disabled={deciding} onClick={() => keepWaiting(change.id)}>Cancel</button>
            </div> : <div className="team-decision">
              <button type="button" className="team-approve" disabled={deciding} aria-label={`Approve ${what}`} onClick={() => void decide(change, 'approve')}>Approve</button>
              <button type="button" className="team-undo" disabled={deciding} data-reject={change.id} aria-label={`Reject ${what}`}
                onClick={() => { setNotice(null); setRejecting(change.id) }}>Reject</button>
            </div>}
          </li>
        })}
      </ol>}
    </div>
  )
}
