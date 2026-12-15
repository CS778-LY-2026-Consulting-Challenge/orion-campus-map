import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../shared/brand'
import type { BuildingData } from '../../shared/types'
import { TeamUpdates } from './TeamUpdates'
import type { TeamCheck } from './useTeamCheck'
import { WaitingChanges } from './WaitingChanges'
import './team.css'

type Props = {
  /** The building the team checks; null while it loads. */
  building: BuildingData | null
  buildingFailed: boolean
  team: TeamCheck
  onClose: () => void
}

/** For the Orion team, behind its passphrase: changes to check (#306), and recent updates with undo (#148). */
export function TeamScreen({ building, buildingFailed, team, onClose }: Props) {
  const { passphrase, refusal, waiting } = team
  const [draft, setDraft] = useState('')
  const [draftError, setDraftError] = useState<string | null>(null)
  const [view, setView] = useState<'waiting' | 'updates'>('waiting')
  const heading = useRef<HTMLHeadingElement>(null)
  const passphraseInput = useRef<HTMLInputElement>(null)
  // The form and the lists replace each other: unlocked, the heading leads; locked, the passphrase.
  useEffect(() => { (passphrase ? heading.current : passphraseInput.current)?.focus() }, [passphrase])
  const formError = draftError ?? refusal

  const unlock = () => {
    const key = draft.trim()
    if (!key) { setDraftError('Enter the team passphrase.'); return }
    setDraft('')
    setView('waiting')
    team.unlock(key)
  }

  return (
    <section className="app-placeholder team-updates" aria-label="Team check">
      <div className="app-placeholder-heading">
        <h1 ref={heading} tabIndex={-1}>Team check</h1>
        <button type="button" aria-label="Close team check" onClick={onClose}><Icon name="close" size={22} /></button>
      </div>
      <p className="team-updates-intro">For the Orion team. {building ? building.building.name : buildingFailed ? 'The building could not be loaded. Reload the page to try again.' : 'Loading the building…'}</p>
      {!passphrase || !building ? (
        <form className="team-unlock" noValidate onSubmit={(event) => { event.preventDefault(); unlock() }}>
          <label htmlFor="team-passphrase">Team passphrase</label>
          <input ref={passphraseInput} id="team-passphrase" type="password" autoComplete="off" value={draft}
            aria-invalid={formError !== null} aria-describedby={formError ? 'team-passphrase-error' : undefined}
            onChange={(event) => { setDraft(event.target.value); setDraftError(null) }} />
          {formError && <p id="team-passphrase-error" role="alert" className="team-error">{formError}</p>}
          <button type="submit" disabled={!building}>Open</button>
        </form>
      ) : <>
        <div className="team-updates-tools">
          <div className="team-views" role="group" aria-label="Show">
            <button type="button" aria-pressed={view === 'waiting'} onClick={() => setView('waiting')}>Waiting{waiting.phase === 'ready' && ` (${waiting.changes.length})`}</button>
            <button type="button" aria-pressed={view === 'updates'} onClick={() => setView('updates')}>Recent updates</button>
          </div>
          <button type="button" onClick={() => team.lock()}>Lock</button>
        </div>
        {view === 'waiting'
          ? <WaitingChanges building={building} passphrase={passphrase} team={team} />
          : <TeamUpdates buildingId={building.building.id} passphrase={passphrase} team={team} />}
      </>}
    </section>
  )
}
