import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ApiError, listRecentUpdates, undoUpdate } from '../../api/facilities'
import { Icon } from '../../shared/brand'
import type { FacilityUpdate } from '../../shared/types'
import { updatedLabel } from '../places/updateChoices'
import { useNow } from '../places/useNow'
import { canUndo, describeUpdate, teamErrorMessage } from './updateDescriptions'
import { latestOnly } from './latestOnly'
import './team.css'

type Props = {
  /** The building whose updates the team checks; null while it loads. */
  building: { id: string; name: string } | null
  buildingFailed: boolean
  /** Kept in memory only, so it is not left on a borrowed phone. */
  passphrase: string | null
  onPassphrase: (passphrase: string | null) => void
  onClose: () => void
}

type List = { phase: 'loading' } | { phase: 'ready'; updates: FacilityUpdate[] } | { phase: 'failed'; message: string }

/**
 * The team's recent updates and undo (#148, #151). An undo changes what
 * everyone sees, so it asks once more before it is sent.
 */
export function TeamUpdates({ building, buildingFailed, passphrase, onPassphrase, onClose }: Props) {
  const now = useNow()
  const [draft, setDraft] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [list, setList] = useState<List>({ phase: 'loading' })
  const [confirming, setConfirming] = useState<string | null>(null)
  const [undoing, setUndoing] = useState(false)
  const [notice, setNotice] = useState<{ text: string; failed: boolean } | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const confirmButton = useRef<HTMLButtonElement>(null)
  const passphraseInput = useRef<HTMLInputElement>(null)
  // The form and the list replace each other: unlocked, the heading leads; locked, the passphrase.
  useEffect(() => { (passphrase ? heading.current : passphraseInput.current)?.focus() }, [passphrase])

  // Lock, a new unlock or a reload makes answers to earlier requests stale.
  const requests = useRef(latestOnly()).current
  const lock = () => {
    requests.cancel()
    onPassphrase(null)
  }

  const refused = (error: ApiError) => {
    onPassphrase(null)
    setFormError(teamErrorMessage(error))
  }

  // The list starts as loading; a later load says so where it starts, such as Retry.
  const load = (key: string, buildingId: string) => {
    const current = requests.start()
    return listRecentUpdates(buildingId, key).then(
      (updates) => { if (current()) setList({ phase: 'ready', updates }) },
      (error: unknown) => {
        if (!(error instanceof ApiError)) throw error
        if (!current()) return
        if (error.status === 401) refused(error)
        else setList({ phase: 'failed', message: teamErrorMessage(error) })
      })
  }
  const loadShown = useEffectEvent(() => { if (passphrase && building) void load(passphrase, building.id) })
  useEffect(() => { loadShown() }, [building?.id])

  // Undo and Keep replace each other, so focus follows the one that appears.
  const focusAfterConfirm = useRef<string | null>(null)
  useEffect(() => {
    if (confirming) confirmButton.current?.focus()
    else if (focusAfterConfirm.current) listRef.current?.querySelector<HTMLElement>(`[data-update="${CSS.escape(focusAfterConfirm.current)}"]`)?.focus()
    focusAfterConfirm.current = null
  }, [confirming])

  const unlock = () => {
    const key = draft.trim()
    if (!key) { setFormError('Enter the team passphrase.'); return }
    setFormError(null)
    setDraft('')
    onPassphrase(key)
    setList({ phase: 'loading' })
    if (building) void load(key, building.id)
  }

  const undo = async (update: FacilityUpdate) => {
    if (!passphrase || !building) return
    setUndoing(true)
    setNotice(null)
    const current = requests.start()
    try {
      await undoUpdate(update.id, passphrase)
      // Locked while the undo was sent: it is saved, but this screen no longer shows the list.
      if (!current()) return
      setConfirming(null)
      setNotice({ text: `Undone: ${update.facilityName}. Everyone now sees the earlier version.`, failed: false })
      await load(passphrase, building.id)
      heading.current?.focus()
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      if (!current()) return
      if (error.status === 401) refused(error)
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
    <section className="app-placeholder team-updates" aria-label="Team updates"
      onKeyDown={(event) => {
        // Esc first leaves the question about one undo, then the screen (handled by the app).
        if (event.key === 'Escape' && confirming) {
          event.stopPropagation()
          focusAfterConfirm.current = confirming
          setConfirming(null)
        }
      }}>
      <div className="app-placeholder-heading">
        <h1 ref={heading} tabIndex={-1}>Recent updates</h1>
        <button type="button" aria-label="Close team updates" onClick={onClose}><Icon name="close" size={22} /></button>
      </div>
      <p className="team-updates-intro">For the Orion team. {building ? building.name : buildingFailed ? 'The building could not be loaded. Reload the page to try again.' : 'Loading the building…'}</p>
      {!passphrase ? (
        <form className="team-unlock" noValidate onSubmit={(event) => { event.preventDefault(); unlock() }}>
          <label htmlFor="team-passphrase">Team passphrase</label>
          <input ref={passphraseInput} id="team-passphrase" type="password" autoComplete="off" value={draft}
            aria-invalid={formError !== null} aria-describedby={formError ? 'team-passphrase-error' : undefined}
            onChange={(event) => { setDraft(event.target.value); setFormError(null) }} />
          {formError && <p id="team-passphrase-error" role="alert" className="team-error">{formError}</p>}
          <button type="submit" disabled={!building}>Show updates</button>
        </form>
      ) : <>
        <div className="team-updates-tools">
          <p role="status" className={notice?.failed ? 'team-error' : 'team-notice'}>{notice?.text}</p>
          <button type="button" onClick={() => { lock(); setNotice(null) }}>Lock</button>
        </div>
        {list.phase === 'loading' ? <p role="status">Loading updates…</p>
          : list.phase === 'failed' ? <p role="alert" className="team-error">{list.message} <button type="button"
            onClick={() => { setList({ phase: 'loading' }); if (building) void load(passphrase, building.id) }}>Retry</button></p>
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
                  <p>Everyone will see the earlier version.</p>
                  <button ref={confirmButton} type="button" className="team-confirm-undo" disabled={undoing} onClick={() => void undo(update)}>
                    {undoing ? 'Undoing…' : 'Undo for everyone'}
                  </button>
                  <button type="button" disabled={undoing} onClick={() => { focusAfterConfirm.current = update.id; setConfirming(null) }}>Keep</button>
                </div> : <button type="button" className="team-undo" data-update={update.id} disabled={undoing}
                  aria-label={`Undo ${action.toLowerCase()}, ${update.facilityName}`} onClick={() => { setNotice(null); setConfirming(update.id) }}>Undo</button>)}
              </li>
            })}
          </ol>}
      </>}
    </section>
  )
}
