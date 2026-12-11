import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Facility } from '../../shared/types'
import { Icon } from '../../shared/brand'
import { useSheetViewport } from './useSheetViewport'
import { reportFor, reportSummary, saveReport, type SaveReport, type UpdateStatus, type UsageChoice } from './updateChoices'

/**
 * Updating usage from a facility card (#146, design handoff v1.0): one button
 * opens one short card. A group is all working, or some not working with how
 * many; "none here" is a secondary answer. Closing the card sends nothing.
 * No sign-in is needed.
 */
export function StateUpdate({ facility, onSave, onCancel, onSaved, children }: {
  facility: Facility; onSave: SaveReport; onCancel: () => void; onSaved: () => void; children?: ReactNode
}) {
  const sheet = useSheetViewport()
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])
  const [choice, setChoice] = useState<UsageChoice | null>(null)
  const [faulty, setFaulty] = useState('1')
  const [available, setAvailable] = useState('1')
  const [restFaulty, setRestFaulty] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [status, setStatus] = useState<UpdateStatus>({ phase: 'idle' })
  // The version the student saw when they opened the card. If someone else
  // saves first, the server refuses this save and the card shows theirs.
  const [seenVersion, setSeenVersion] = useState<number | null>(facility.version)

  const { quantity, name } = facility
  const group = quantity > 1
  const saving = status.phase === 'saving'
  // A save with no clear answer is kept as it was, so Retry sends the same one.
  const uncertain = status.phase === 'failed' && status.retry ? status : null
  const last = facility.state.condition !== 'unknown' || facility.state.presence === 'absent' ? reportSummary(facility).headline : null

  const report = (next: UpdateStatus) => {
    setStatus(next)
    if (next.phase === 'saved') onSaved()
    // Refused, so nothing was saved: the next save starts from what the card shows now.
    if (next.phase === 'failed' && !next.retry) setSeenVersion(null)
  }

  // Choosing swaps the choice buttons for the chosen answer, and Change swaps
  // them back: the pressed button goes, so focus moves to what replaced it.
  const choiceChanged = useRef(false)
  const chosenButton = useRef<HTMLButtonElement>(null)
  const choicesGroup = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!choiceChanged.current) return
    choiceChanged.current = false
    const target = choice === null ? choicesGroup.current?.querySelector('button') : chosenButton.current
    target?.focus()
  }, [choice])
  const choose = (next: UsageChoice | null) => {
    choiceChanged.current = true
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
    const working = Number(available)
    if (choice === 'partial' && !(Number.isInteger(working) && working >= 1 && working < quantity)) {
      setProblem(`Enter how many work, from 1 to ${quantity - 1}.`)
      return
    }
    setProblem(null)
    const change = choice === 'partial'
      ? { condition: 'partial' as const, presence: 'present' as const, workingCount: working, faultyCount: restFaulty ? quantity - working : 0 }
      : reportFor(choice, choice === 'all-faulty' ? quantity : count)
    void saveReport(change, seenVersion ?? facility.version, onSave, report)
  }

  const locked = saving || uncertain !== null
  const choiceLabels: Record<UsageChoice, string> = { working: group ? 'All working' : 'Working', partial: 'Partly available', 'all-faulty': group ? 'None working' : 'Not working', 'not-working': 'Only found some faulty', absent: group ? 'None of them are here' : 'It is not here' }
  return (
    <section ref={sheet} className="place-sheet facility-task-sheet facility-report-sheet" aria-label="Report usage"
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === 'Escape') { event.preventDefault(); if (!saving) onCancel() }
      }}>
      <header className="facility-task-heading">
        <button type="button" className="facility-task-back" disabled={saving} onClick={onCancel} aria-label="Back to details"><Icon name="back" size={21} /></button>
        <div><h2 ref={heading} tabIndex={-1}>Share what you found</h2><p>{group ? `${name} · ${quantity} in total` : name}</p></div>
      </header>
      <form className="facility-task-form" noValidate onSubmit={(event) => { event.preventDefault(); submit() }}>
        <div className="place-sheet-scroll">
          {choice === null && <p className="facility-question">What did you find?</p>}
          {last && status.phase === 'failed' && !status.retry && <p className="state-update-last">Last report: {last}</p>}
          {choice !== null ? <button ref={chosenButton} type="button" className="state-update-selected" disabled={locked} onClick={() => choose(null)}>
            <span>{choiceLabels[choice]}</span><small>Change</small>
          </button> : <><div ref={choicesGroup} className="state-update-choices" role="group" aria-label="What did you find?">
            <button type="button" disabled={locked} aria-pressed={choice === 'working'} onClick={() => choose('working')}>
              <Icon name="working" size={22} />{group ? 'All working' : 'Working'}<span className="usage-choice-check" aria-hidden="true">{choice === 'working' ? '✓' : ''}</span>
            </button>
            {group && <button type="button" disabled={locked} aria-pressed={choice === 'partial'} onClick={() => choose('partial')}>
              <Icon name="partial" size={22} />Partly available<span className="usage-choice-check" aria-hidden="true">{choice === 'partial' ? '✓' : ''}</span>
            </button>}
            <button type="button" disabled={locked} aria-pressed={choice === 'all-faulty'} onClick={() => choose('all-faulty')}>
              <Icon name="notWorking" size={22} />{group ? 'None working' : 'Not working'}<span className="usage-choice-check" aria-hidden="true">{choice === 'all-faulty' ? '✓' : ''}</span>
            </button>
          </div>
          <div className="state-update-other">
            {group && <button type="button" className="state-update-absent" disabled={locked} onClick={() => choose('not-working')}>Only found some faulty?</button>}
            <button type="button" className="state-update-absent" disabled={locked} onClick={() => choose('absent')}>{group ? 'None of them are here' : 'It is not here'}</button>
          </div></>}
          {choice === 'working' && group && <p className="state-update-note">All {quantity} checked and working.</p>}
          {choice === 'partial' && <>
            <label className="state-update-count"><span>How many work?</span><span><input type="number" inputMode="numeric" min={1} max={quantity - 1} step={1} required disabled={locked}
              value={available} onChange={(event) => setAvailable(event.target.value)} /> of {quantity}</span></label>
            <label className="state-update-rest"><input type="checkbox" disabled={locked} checked={restFaulty} onChange={(event) => setRestFaulty(event.target.checked)} />The rest were checked and are not working</label>
            {!restFaulty && <p className="state-update-note">The rest stay unconfirmed.</p>}
          </>}
          {choice === 'not-working' && group && <>
            <label className="state-update-count">
              <span>How many are not working?</span>
              <span><input type="number" inputMode="numeric" min={1} max={quantity} step={1} required disabled={locked}
                value={faulty} onChange={(event) => setFaulty(event.target.value)} /> of {quantity}</span>
            </label>
            <p className="state-update-note">The rest stay unconfirmed.</p>
          </>}
          {problem && <p role="alert" className="facility-task-error">{problem}</p>}
          <p role="status" className="state-update-status">{saving && 'Saving… The first save in a while can take up to a minute.'}</p>
          {status.phase === 'failed' && (
            <div role="alert" className="state-update-failed">
              <p><strong>Not saved yet.</strong> {status.retry ? 'Your answer is kept. ' : ''}{status.reason}</p>
            </div>
          )}
        </div>
        <footer className="facility-task-actions">
          <button type="submit" className="state-update-submit" disabled={saving || choice === null}>{saving ? 'Submitting…' : uncertain ? 'Retry submission' : 'Share update'}</button>
        </footer>
      </form>
      {children}
    </section>
  )
}
