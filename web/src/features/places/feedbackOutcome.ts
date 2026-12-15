// What the card does when confirming or thanking a report fails (#296, #297).
import { ApiError, canRetry } from '../../api/facilities'

export type FeedbackOutcome =
  /** The shown report is no longer current (412, or 409 when it was cleared): load the newest one. */
  | { kind: 'replaced' }
  /** This browser made the report (409 own-report). */
  | { kind: 'own' }
  /** A thanks may have been counted but no answer came: it is not sent again (ADR 0002, at most once). */
  | { kind: 'unknown' }
  /** Not saved: say why, and offer Retry when sending the same again can work. */
  | { kind: 'failed'; reason: string; retry: boolean }

const reasonFor = (error: ApiError) => error.kind === 'offline' ? 'Check your connection and try again.' : error.message

/** Refusals that confirming and thanking share. */
function refusal(error: ApiError): FeedbackOutcome {
  if (error.status === 412) return { kind: 'replaced' }
  if (error.status === 409) return error.code === 'own-report' ? { kind: 'own' } : { kind: 'replaced' }
  return { kind: 'failed', reason: reasonFor(error), retry: canRetry(error) }
}

/** A confirmation counts once per browser on the server, so a lost answer is simply retried. */
export const confirmOutcome = (error: ApiError): FeedbackOutcome => refusal(error)

/**
 * The server adds one for every thanks it gets, so a thanks whose answer was
 * lost (no answer, or a server failure) is kept as sent. Any other refusal
 * counted nothing, and the student can send it again.
 */
export function thanksOutcome(error: ApiError): FeedbackOutcome {
  if (error.kind === 'offline' || (error.status ?? 0) >= 500) return { kind: 'unknown' }
  return refusal(error)
}
