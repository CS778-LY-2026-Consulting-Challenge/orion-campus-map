import { useEffect, useReducer, useRef, useState } from 'react'
import { ApiError, canRetry } from '../../api/facilities'
import { Icon } from '../../shared/brand'
import type { Facility } from '../../shared/types'
import { feedbackLog } from './feedbackLog'
import { afterConfirming, confirmLabel, shownReport } from './reportStanding'

/** What the card can send about the shown report (#296, #297). Each rejects with ApiError when not saved. */
export type ReportFeedbackActions = {
  confirm: (reportVersion: number) => Promise<void>
  count: (reportVersion: number, kind: 'seen' | 'thanks') => Promise<void>
  /** Loads the list again, for when loading the newest report failed. */
  reload: () => void
}

type Step = { phase: 'saving' } | { phase: 'failed'; reason: string; retry: boolean }

/**
 * "Still right?" and "Say thanks" for the report on a facility card (#296,
 * #297, design #295). Confirming says the student checked the report; thanks
 * does not confirm it. The phone that made a report sees neither. A report
 * replaced while the card was open is loaded again before anything is sent.
 */
export function ReportFeedback({ facility, actions }: { facility: Facility; actions: ReportFeedbackActions }) {
  const reportVersion = shownReport(facility)
  const log = feedbackLog()
  const [, refresh] = useReducer((n: number) => n + 1, 0)
  // Steps belong to one report: a newer report starts with none.
  const [confirmStep, setConfirmStep] = useState<{ version: number; step: Step } | null>(null)
  const [thanksStep, setThanksStep] = useState<{ version: number; step: Step } | null>(null)
  // The report a send found replaced (412): wait until the newest one is shown.
  const [replaced, setReplaced] = useState<number | null>(null)

  const done = reportVersion === null ? {} : log.get(facility.id, reportVersion)
  const own = done.own === true

  // Opening the card counts as seen, once per phone for each report. A failed count is dropped.
  const count = useRef(actions.count)
  useEffect(() => { count.current = actions.count })
  useEffect(() => {
    if (reportVersion === null || own || log.get(facility.id, reportVersion).seen) return
    log.mark(facility.id, reportVersion, 'seen')
    count.current(reportVersion, 'seen').catch((error: unknown) => { if (!(error instanceof ApiError)) throw error })
  }, [facility.id, reportVersion, own, log])

  if (reportVersion === null) return null
  if (own) return <p className="report-own-note">Your update. Other students can confirm and thank it.</p>

  const loadingNewer = replaced === reportVersion
  const justUpdated = replaced !== null && !loadingNewer
  const confirming = confirmStep?.version === reportVersion ? confirmStep.step : null
  const thanking = thanksStep?.version === reportVersion ? thanksStep.step : null

  /** Handles a refusal that every send shares; true when it was one of them. */
  const refused = (error: ApiError) => {
    if (error.status === 412) { setReplaced(reportVersion); return true }
    if (error.status === 409) { log.mark(facility.id, reportVersion, 'own'); refresh(); return true }
    return false
  }

  const confirm = async () => {
    setConfirmStep({ version: reportVersion, step: { phase: 'saving' } })
    try {
      await actions.confirm(reportVersion)
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setConfirmStep(refused(error) ? null : { version: reportVersion, step: { phase: 'failed', reason: reasonFor(error), retry: canRetry(error) } })
      return
    }
    log.mark(facility.id, reportVersion, 'confirmed')
    setConfirmStep(null)
    setReplaced(null)
  }

  const thank = async () => {
    setThanksStep({ version: reportVersion, step: { phase: 'saving' } })
    try {
      await actions.count(reportVersion, 'thanks')
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setThanksStep(refused(error) ? null : { version: reportVersion, step: { phase: 'failed', reason: reasonFor(error), retry: canRetry(error) } })
      return
    }
    log.mark(facility.id, reportVersion, 'thanked')
    setThanksStep(null)
  }

  return (
    <section className="report-feedback" aria-label="Checked this facility?">
      <h3>Checked this facility?</h3>
      {loadingNewer ? <div className="report-feedback-reload" role="status">
        <p>A newer report arrived. Loading the latest update…</p>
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
          <button type="button" disabled={done.thanked || thanking?.phase === 'saving'} onClick={() => void thank()}>
            <Icon name="save" size={20} />{done.thanked ? 'Thanks sent' : thanking?.phase === 'saving' ? 'Sending…' : 'Say thanks'}
          </button>
          <span>{done.thanked ? 'Thanks doesn\'t confirm it.' : 'Thanks for this update'}</span>
        </div>
        <p className="report-feedback-status" role="status">{done.confirmed && confirmStep === null ? afterConfirming(facility.state) : ''}</p>
        {confirming?.phase === 'failed' && <p className="report-feedback-error" role="alert"><strong>Confirmation not saved.</strong> {confirming.reason}</p>}
        {thanking?.phase === 'failed' && <p className="report-feedback-error" role="alert"><strong>Thanks not sent.</strong> {thanking.reason}</p>}
      </>}
    </section>
  )
}

const reasonFor = (error: ApiError) => error.kind === 'offline' ? 'Check your connection and try again.' : error.message
