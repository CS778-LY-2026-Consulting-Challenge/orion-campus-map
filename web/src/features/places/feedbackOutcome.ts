// What the card does when confirming or thanking a report fails (#296, #297,
// failure wording agreed on #295).
import { ApiError } from '../../api/facilities'

export type FeedbackOutcome =
  /** The shown report is no longer current (412, or 409 when it was cleared): load the newest one. */
  | { kind: 'replaced' }
  /** This browser made the report (409 own-report). */
  | { kind: 'own' }
  /** A thanks may have been counted but no answer came: it is not sent again (ADR 0002, at most once). */
  | { kind: 'unknown' }
  /** Say why; Retry when sending the same again can work. */
  | { kind: 'failed'; reason: string; retry: boolean }

/** No answer came, or the server failed: the request may have been saved. */
const noAnswer = (error: ApiError) => error.kind === 'offline' || (error.status ?? 0) >= 500

/** Refusals that confirming and thanking share; null for the rest. */
function shared(error: ApiError): FeedbackOutcome | null {
  if (error.status === 412) return { kind: 'replaced' }
  if (error.status === 409) return error.code === 'own-report' ? { kind: 'own' } : { kind: 'replaced' }
  return null
}

/**
 * A confirmation counts once per browser on the server, so one that got no
 * answer is retried as it is. The card never says it was not counted unless
 * the server said so.
 */
export function confirmOutcome(error: ApiError): FeedbackOutcome {
  if (noAnswer(error)) return { kind: 'failed', reason: 'Your confirmation may not have been saved. Please try again.', retry: true }
  if (error.status === 429) return { kind: 'failed', reason: 'It was not saved. Wait a moment, then try again.', retry: true }
  return shared(error) ?? { kind: 'failed', reason: 'The server rejected this confirmation. It was not saved.', retry: false }
}

/**
 * The server adds one for every thanks it gets, so a thanks that got no answer
 * is kept as sent. Any other refusal counted nothing, and it can be sent again.
 */
export function thanksOutcome(error: ApiError): FeedbackOutcome {
  if (noAnswer(error)) return { kind: 'unknown' }
  if (error.status === 429) return { kind: 'failed', reason: 'Thanks not sent. Wait a moment, then try again.', retry: true }
  return shared(error) ?? { kind: 'failed', reason: 'Thanks not sent.', retry: true }
}
