import { Icon } from '../../shared/brand'
import type { Facility } from '../../shared/types'
import { afterConfirming, confirmLabel } from './reportStanding'
import type { ReportFeedback } from './useReportFeedback'

/**
 * "Still right?" on a facility card (#296, design #295): confirms the shown
 * report, for a student who checked it. Failures replace the button in place.
 * The browser that made the report sees a note instead.
 */
export function ConfirmReport({ facility, feedback }: { facility: Facility; feedback: ReportFeedback }) {
  const { done, own, confirming, thanking, loadingNewer, justUpdated } = feedback
  if (feedback.reportVersion === null) return null
  if (own) return <p className="report-own-note">Your update. Other students can confirm and thank it.</p>
  if (loadingNewer) return <div className="report-feedback-reload" role="status">
    <p>This report changed. Loading the latest update…</p>
    <button type="button" onClick={feedback.reload}>Try again</button>
  </div>

  const problem = confirming?.phase === 'failed' ? confirming.reason
    : thanking?.phase === 'failed' ? thanking.reason
      : thanking?.phase === 'unknown' ? 'No answer came, so your thanks may already be counted. It won\'t be sent twice.' : null
  const rejected = confirming?.phase === 'failed' && !confirming.retry
  return (
    <div className="report-feedback">
      {justUpdated && <p className="report-feedback-note" role="status">This report was just updated. Please check it again.</p>}
      <p className="report-feedback-question">Only confirm if you checked it yourself.</p>
      {problem && <p className="report-feedback-error" role="alert">{problem}
        {rejected && <> <button type="button" className="report-feedback-link" onClick={feedback.reload}>View the latest report</button></>}
      </p>}
      {done.confirmed
        ? <button type="button" className="report-confirm is-done" disabled><Icon name="working" size={20} />Confirmed by you</button>
        : <button type="button" className="report-confirm" disabled={confirming?.phase === 'saving'} onClick={() => void feedback.confirm()}>
          <Icon name={confirming?.phase === 'failed' && confirming.retry ? 'rotate' : 'working'} size={20} />
          {confirming?.phase === 'saving' ? 'Saving…' : confirming?.phase === 'failed' && confirming.retry ? 'Retry confirmation' : confirmLabel(facility)}
        </button>}
      <p className="report-feedback-status" role="status">{done.confirmed && confirming === null ? afterConfirming(facility.state) : ''}</p>
    </div>
  )
}

/** "Say thanks" for the shown report (#297): a quiet action, sent at most once. Hidden on the browser's own report. */
export function SayThanks({ feedback }: { feedback: ReportFeedback }) {
  const { done, own, thanking, loadingNewer } = feedback
  if (feedback.reportVersion === null || own) return null
  return <button type="button" className="report-thanks" disabled={done.thanked || loadingNewer} onClick={() => void feedback.thank()}>
    <Icon name="save" size={17} />{thanking?.phase === 'saving' ? 'Sending…' : done.thanked ? 'Thanks sent' : 'Say thanks'}
  </button>
}
