import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ApiError, listRecentUpdates, undoUpdate } from '../../api/facilities'
import type { FacilityUpdate } from '../../shared/types'
import { updatedLabel } from '../places/updateChoices'
import { useNow } from '../places/useNow'
import { canUndo, describeUpdate, isDecision, teamErrorMessage } from './updateDescriptions'
import { latestOnly } from './latestOnly'
import type { TeamCheck } from './useTeamCheck'

type Props = { buildingId: string; passphrase: string; team: TeamCheck }

type List = { phase: 'loading' } | { phase: 'ready'; updates: FacilityUpdate[] } | { phase: 'failed'; message: string }

/**
 * The team's recent updates and undo (#148, #151), loaded when this view
 * opens. An undo changes what everyone sees, so it asks once more before it
 * is sent.
 */
export function TeamUpdates({ buildingId, passphrase, team }: Props) {
  const now = useNow()
  const [list, setList] = useState<List>({ phase: 'loading' })
  const [confirming, setConfirming] = useState<string | null>(null)
  const [undoing, setUndoing] = useState(false)
  const [notice, setNotice] = useState<{ text: string; failed: boolean } | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const confirmButton = useRef<HTMLButtonElement>(null)

  // Closing this view, such as by Lock, or a reload makes answers to earlier requests stale.
  const [requests] = useState(latestOnly)
  useEffect(() => () => requests.cancel(), [requests])

  // The list starts as loading; a later load says so where it starts, such as Retry.
  const load = () => {
    const current = requests.start()
    return listRecentUpdates(buildingId, passphrase).then(
      (updates) => { if (current()) setList({ phase: 'ready', updates }) },
      (error: unknown) => {
        if (!(error instanceof ApiError)) throw error
        if (!current()) return
        if (error.status === 401) team.lock(teamErrorMessage(error))
        else setList({ phase: 'failed', message: teamErrorMessage(error) })
      })
  }
  const loadShown = useEffectEvent(() => { void load() })
  useEffect(() => { loadShown() }, [buildingId])

  // Undo and Keep replace each other, so focus follows the one that appears.
  const focusAfterConfirm = useRef<string | null>(null)
  useEffect(() => {
    if (confirming) confirmButton.current?.focus()
    else if (focusAfterConfirm.current) listRef.current?.querySelector<HTMLElement>(`[data-update="${CSS.escape(focusAfterConfirm.current)}"]`)?.focus()
    focusAfterConfirm.current = null
  }, [confirming])

  const undo = async (update: FacilityUpdate) => {
    setUndoing(true)
    setNotice(null)
    const current = requests.start()
    try {
      await undoUpdate(update.id, passphrase)
      // Closed while the undo was sent: it is saved, but nothing here shows it.
      if (!current()) return
      setConfirming(null)
      setNotice({ text: `Undone: ${update.facilityName}. ${isDecision(update) ? 'The change is waiting for a check again.' : 'Everyone now sees the earlier version.'}`, failed: false })
      // An undone decision puts its change back on the waiting list.
      await Promise.all([load(), team.reload()])
      heading.current?.focus()
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      if (!current()) return
      if (error.status === 401) team.lock(teamErrorMessage(error))
      else {
        focusAfterConfirm.current = update.id
        setConfirming(null)
        setNotice({ text: teamErrorMessage(error), failed: true })
      }
    } finally {
      setUndoing(false)
    }
  }

  return (
    <div onKeyDown={(event) => {
      // Esc first leaves the question about one undo, then the screen (handled by the app).
      if (event.key === 'Escape' && confirming) {
        event.stopPropagation()
        focusAfterConfirm.current = confirming
        setConfirming(null)
      }
    }}>
      <h2 ref={heading} tabIndex={-1} className="team-count">Recent updates</h2>
      <p role="status" className={notice?.failed ? 'team-error' : 'team-notice'}>{notice?.text}</p>
      {list.phase === 'loading' ? <p role="status">Loading updates…</p>
        : list.phase === 'failed' ? <p role="alert" className="team-error">{list.message} <button type="button"
          onClick={() => { setList({ phase: 'loading' }); void load() }}>Retry</button></p>
        : list.updates.length === 0 ? <p>No updates yet.</p>
        : <ol ref={listRef} className="team-update-list" aria-label={`${list.updates.length} newest updates, newest first`}>
          {list.updates.map((update) => {
            const { action, detail } = describeUpdate(update)
            return <li key={update.id}>
              <div className="team-update-text">
                <strong>{update.facilityName}</strong>
                <span>{action}{detail && <> · {detail}</>}</span>
                <small>{update.by === 'team' ? 'By the team' : 'By a student'} · <time dateTime={update.at}>{updatedLabel(update.at, now)}</time></small>
              </div>
              {canUndo(update) && (confirming === update.id ? <div className="team-confirm" role="group" aria-label={`Undo ${action.toLowerCase()}, ${update.facilityName}?`}>
                <p>{isDecision(update) ? 'The change waits for a check again.' : 'Everyone will see the earlier version.'}</p>
                <button ref={confirmButton} type="button" className="team-confirm-undo" disabled={undoing} onClick={() => void undo(update)}>
                  {undoing ? 'Undoing…' : 'Undo for everyone'}
                </button>
                <button type="button" disabled={undoing} onClick={() => { focusAfterConfirm.current = update.id; setConfirming(null) }}>Keep</button>
              </div> : <button type="button" className="team-undo" data-update={update.id} disabled={undoing}
                aria-label={`Undo ${action.toLowerCase()}, ${update.facilityName}`} onClick={() => { setNotice(null); setConfirming(update.id) }}>Undo</button>)}
            </li>
          })}
        </ol>}
    </div>
  )
}
