import { useState } from 'react'
import type { Facility } from '../../shared/types'
import { Icon } from '../../shared/brand'
import { reportFor, reportSummary, saveReport, type SaveReport, type UpdateStatus, type UsageChoice } from './updateChoices'

/** Brings a card that just opened into view: on a phone the details sheet is short. */
const reveal = (element: HTMLElement | null) => element?.scrollIntoView({ block: 'nearest' })

/**
 * Updating usage from a facility card (#146, design handoff v1.0): one button
 * opens one short card. A group is all working, or some not working with how
 * many; "none here" is a secondary answer. Closing the card sends nothing.
 * No sign-in is needed.
 */
export function StateUpdate({ facility, onSave }: { facility: Facility; onSave: SaveReport }) {
  const [open, setOpen] = useState(false)
  const [choice, setChoice] = useState<UsageChoice | null>(null)
  const [faulty, setFaulty] = useState('1')
  const [problem, setProblem] = useState<string | null>(null)
  const [status, setStatus] = useState<UpdateStatus>({ phase: 'idle' })
  // The version the student saw when they opened the card. If someone else
  // saves first, the server refuses this save and the card shows theirs.
  const [seenVersion, setSeenVersion] = useState<number | null>(null)

  const { quantity, name } = facility
  const group = quantity > 1
  const saving = status.phase === 'saving'
  // A save with no clear answer is kept as it was, so Retry sends the same one.
  const uncertain = status.phase === 'failed' && status.retry ? status : null
  const last = facility.state.condition !== 'unknown' || facility.state.presence === 'absent' ? reportSummary(facility).headline : null

  const report = (next: UpdateStatus) => {
    setStatus(next)
    if (next.phase === 'saved') setOpen(false)
    // Refused, so nothing was saved: the next save starts from what the card shows now.
    if (next.phase === 'failed' && !next.retry) setSeenVersion(null)
  }

  const start = () => {
    setOpen(true)
    setChoice(null)
    setFaulty('1')
    setProblem(null)
    setStatus({ phase: 'idle' })
    setSeenVersion(facility.version)
  }

  const choose = (next: UsageChoice) => {
    setChoice(next)
    setProblem(null)
  }

  const submit = () => {
    if (uncertain) {
      void saveReport(uncertain.change, uncertain.version, onSave, report, uncertain.requestId)
      return
    }
    if (choice === null) { setProblem('Choose what you found.'); return }
    const count = group ? Number(faulty) : 1
    if (choice === 'not-working' && !(Number.isInteger(count) && count >= 1 && count <= quantity)) {
      setProblem(`Enter how many are not working, from 1 to ${quantity}.`)
      return
    }
    setProblem(null)
    void saveReport(reportFor(choice, count), seenVersion ?? facility.version, onSave, report)
  }

  if (!open) return (
    <section className="state-update" aria-label="Update usage">
      <button type="button" className="state-update-open" onClick={start}><Icon name="working" size={18} />Update usage</button>
      {/* Always in the page, so screen readers announce each change. */}
      <p role="status" className="state-update-status">{status.phase === 'saved' && 'Saved for everyone. Thanks!'}</p>
    </section>
  )

  const locked = saving || uncertain !== null
  return (
    <form ref={reveal} className="state-update state-update--open" aria-labelledby="state-update-heading" noValidate
      onSubmit={(event) => { event.preventDefault(); submit() }}>
      <h3 id="state-update-heading">Update usage</h3>
      <p className="state-update-context">{group ? `${name} · ${quantity} in total` : name}</p>
      {last && <p className="state-update-last">Last report: {last}</p>}
      <div className="state-update-choices" role="group" aria-label="What did you find?">
        <button type="button" disabled={locked} aria-pressed={choice === 'working'} onClick={() => choose('working')}>
          {group ? 'All working' : 'Working'}
        </button>
        <button type="button" disabled={locked} aria-pressed={choice === 'not-working'} onClick={() => choose('not-working')}>
          {group ? 'Some not working' : 'Not working'}
        </button>
      </div>
      {choice === 'working' && group && <p className="state-update-note">All {quantity} checked and working.</p>}
      {choice === 'not-working' && group && <>
        <label className="state-update-count">
          <span>How many are not working?</span>
          <span><input type="number" inputMode="numeric" min={1} max={quantity} step={1} required disabled={locked}
            value={faulty} onChange={(event) => setFaulty(event.target.value)} /> of {quantity}</span>
        </label>
        <p className="state-update-note">The rest stay unconfirmed.</p>
      </>}
      <button type="button" className="state-update-absent" disabled={locked} aria-pressed={choice === 'absent'} onClick={() => choose('absent')}>
        {group ? 'None of them are here' : 'It is not here'}
      </button>
      {problem && <p role="alert" className="add-error">{problem}</p>}
      <p role="status" className="state-update-status">{saving && 'Saving… The first save in a while can take up to a minute.'}</p>
      {status.phase === 'failed' && (
        <div role="alert" className="state-update-failed">
          <p><strong>Not saved yet.</strong> {status.retry ? 'Your answer is kept. ' : ''}{status.reason}</p>
        </div>
      )}
      <div className="state-update-actions">
        <button type="button" className="state-update-cancel" disabled={saving} onClick={() => { setOpen(false); setStatus({ phase: 'idle' }) }}>Cancel</button>
        <button type="submit" className="state-update-submit" disabled={saving}>{saving ? 'Saving…' : uncertain ? 'Retry' : 'Submit update'}</button>
      </div>
    </form>
  )
}
