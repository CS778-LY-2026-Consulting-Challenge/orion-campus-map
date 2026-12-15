import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../../api/facilities'
import { Icon } from '../../shared/brand'
import type { Facility } from '../../shared/types'
import { feedbackLog, useFeedback } from './feedbackLog'
import { confirmOutcome, thanksOutcome, type FeedbackOutcome } from './feedbackOutcome'
import { afterConfirming, confirmLabel, shownReport } from './reportStanding'

/** What the card can send about the shown report (#296, #297). Each rejects with ApiError when not saved. */
export type ReportFeedbackActions = {
  confirm: (reportVersion: number) => Promise<void>
  count: (reportVersion: number, kind: 'seen' | 'thanks') => Promise<void>
  /** Loads the list again, to show the newest report. */
  reload: () => void
}

type Step = { phase: 'saving' } | { phase: 'failed'; reason: string; retry: boolean } | { phase: 'unknown' }

/**
 * "Still right?" and "Say thanks" for the report on a facility card (#296,
 * #297, design #295). Confirming says the student checked the report; thanks
 * does not confirm it. The browser that made a report sees neither. A report
 * replaced while the card was open is loaded again before anything is sent.
 * Seen and thanks are sent at most once per browser for each report, in any tab.
 */
export function ReportFeedback({ facility, actions }: { facility: Facility; actions: ReportFeedbackActions }) {
  const reportVersion = shownReport(facility)
  const log = feedbackLog()
  const done = useFeedback(facility.id, reportVersion)
  // Steps belong to one report: a newer report starts with none.
  const [confirmStep, setConfirmStep] = useState<{ version: number; step: Step } | null>(null)
  const [thanksStep, setThanksStep] = useState<{ version: number; step: Step } | null>(null)
  // The report a send found no longer current: wait until the newest one is shown.
  const [replaced, setReplaced] = useState<number | null>(null)
  const own = done.own === true

  // Opening the card counts as seen, once per browser for each report. A failed count is dropped.
  const count = useRef(actions.count)
  useEffect(() => { count.current = actions.count })
  useEffect(() => {
    if (reportVersion === null || own || !log.claim(facility.id, reportVersion, 'seen')) return
    count.current(reportVersion, 'seen').catch((error: unknown) => { if (!(error instanceof ApiError)) throw error })
  }, [facility.id, reportVersion, own, log])

  if (reportVersion === null) return null
  if (own) return <p className="report-own-note">Your update. Other students can confirm and thank it.</p>

  const loadingNewer = replaced === reportVersion
  const justUpdated = replaced !== null && !loadingNewer
  const confirming = confirmStep?.version === reportVersion ? confirmStep.step : null
  const thanking = thanksStep?.version === reportVersion ? thanksStep.step : null

  /** Acts on a failure; returns the step to show, or null when there is none. */
  const settle = (outcome: FeedbackOutcome): Step | null => {
    if (outcome.kind === 'replaced') { setReplaced(reportVersion); actions.reload(); return null }
    if (outcome.kind === 'own') { log.mark(facility.id, reportVersion, 'own'); return null }
    if (outcome.kind === 'unknown') return { phase: 'unknown' }
    return { phase: 'failed', reason: outcome.reason, retry: outcome.retry }
  }

  const confirm = async () => {
    setConfirmStep({ version: reportVersion, step: { phase: 'saving' } })
    try {
      await actions.confirm(reportVersion)
    } catch (error) {
      setConfirmStep(null)
      if (!(error instanceof ApiError)) throw error
      const step = settle(confirmOutcome(error))
      if (step) setConfirmStep({ version: reportVersion, step })
      return
    }
    log.mark(facility.id, reportVersion, 'confirmed')
    setConfirmStep(null)
    setReplaced(null)
  }

  // A thanks is claimed before it is sent, so a lost answer or another tab cannot send it twice.
  const thank = async () => {
    if (!log.claim(facility.id, reportVersion, 'thanked')) return
    setThanksStep({ version: reportVersion, step: { phase: 'saving' } })
    try {
      await actions.count(reportVersion, 'thanks')
    } catch (error) {
      setThanksStep(null)
      const outcome = error instanceof ApiError ? thanksOutcome(error) : null
      if (outcome?.kind !== 'unknown') log.unmark(facility.id, reportVersion, 'thanked')
      if (!outcome) throw error
      const step = settle(outcome)
      if (step) setThanksStep({ version: reportVersion, step })
      return
    }
    setThanksStep(null)
    setReplaced(null)
  }

  const thanksLabel = thanking?.phase === 'saving' ? 'Sending…' : done.thanked ? 'Thanks sent' : 'Say thanks'
  return (
    <section className="report-feedback" aria-label="Checked this facility?">
      <h3>Checked this facility?</h3>
      {loadingNewer ? <div className="report-feedback-reload" role="status">
        <p>This report changed. Loading the latest update…</p>
        <button type="button" onClick={actions.reload}>Try again</button>
      </div> : <>
        {justUpdated && <p className="report-feedback-note" role="status">This report was just updated. Please check it again.</p>}
        <p className="report-feedback-question">Still right? Only confirm if you checked.</p>
        {done.confirmed
          ? <button type="button" className="report-confirm is-done" disabled><Icon name="working" size={20} />Confirmed by you</button>
          : <button type="button" className="report-confirm" disabled={confirming?.phase === 'saving'} onClick={() => void confirm()}>
            <Icon name="working" size={20} />{confirming?.phase === 'saving' ? 'Saving…' : confirming?.phase === 'failed' && confirming.retry ? 'Retry confirming' : confirmLabel(facility)}
          </button>}
        <div className="report-thanks">
          <button type="button" disabled={done.thanked} onClick={() => void thank()}>
            <Icon name="save" size={20} />{thanksLabel}
          </button>
          <span>{done.thanked && thanking?.phase !== 'saving' ? 'Thanks doesn\'t confirm it.' : 'Thanks for this update'}</span>
        </div>
        <p className="report-feedback-status" role="status">{done.confirmed && confirming === null ? afterConfirming(facility.state) : ''}</p>
        {confirming?.phase === 'failed' && <p className="report-feedback-error" role="alert"><strong>Confirmation not saved.</strong> {confirming.reason}</p>}
        {thanking?.phase === 'failed' && <p className="report-feedback-error" role="alert"><strong>Thanks not sent.</strong> {thanking.reason}</p>}
        {thanking?.phase === 'unknown' && <p className="report-feedback-error" role="status">No answer came, so your thanks may already be counted. It won't be sent twice.</p>}
      </>}
    </section>
  )
}
