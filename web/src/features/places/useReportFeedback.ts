import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../../api/facilities'
import type { Facility } from '../../shared/types'
import { feedbackLog, useFeedback } from './feedbackLog'
import { confirmOutcome, thanksOutcome, type FeedbackOutcome } from './feedbackOutcome'
import { shownReport } from './reportStanding'

/** What the card can send about the shown report (#296, #297). Each rejects with ApiError when not saved. */
export type ReportFeedbackActions = {
  confirm: (reportVersion: number) => Promise<void>
  count: (reportVersion: number, kind: 'seen' | 'thanks') => Promise<void>
  /** Loads the list again, to show the newest report. */
  reload: () => void
}

export type FeedbackStep =
  | { phase: 'saving' }
  /** Not saved: why, and whether the same can be sent again. */
  | { phase: 'failed'; reason: string; retry: boolean }
  /** No answer came; a thanks is then kept as sent (ADR 0002, at most once). */
  | { phase: 'unknown' }

/**
 * Confirming and thanking the report on a facility card (#296, #297, design
 * #295). Confirming says the student checked the report; thanks does not
 * confirm it. The browser that made a report can do neither. A report that is
 * no longer current is loaded again before anything else is sent. Seen and
 * thanks are sent at most once per browser for each report, in any tab.
 * Null facility: a room card, with nothing to confirm.
 */
export function useReportFeedback(facility: Facility | null, actions: ReportFeedbackActions | undefined) {
  const reportVersion = facility && actions ? shownReport(facility) : null
  const facilityId = facility?.id ?? ''
  const log = feedbackLog()
  const done = useFeedback(facilityId, reportVersion)
  // Steps belong to one report: a newer report starts with none.
  const [confirmStep, setConfirmStep] = useState<{ version: number; step: FeedbackStep } | null>(null)
  const [thanksStep, setThanksStep] = useState<{ version: number; step: FeedbackStep } | null>(null)
  // The report a send found no longer current: wait until the newest one is shown.
  const [replaced, setReplaced] = useState<number | null>(null)
  const own = done.own === true

  // Opening the card counts as seen, once per browser for each report. A failed count is dropped.
  const count = useRef(actions?.count)
  useEffect(() => { count.current = actions?.count })
  useEffect(() => {
    if (reportVersion === null || own) return
    void log.claim(facilityId, reportVersion, 'seen').then((claimed) => {
      if (claimed) return count.current?.(reportVersion, 'seen').catch((error: unknown) => { if (!(error instanceof ApiError)) throw error })
    })
  }, [facilityId, reportVersion, own, log])

  /** Acts on a failure; returns the step to show, or null when there is none. */
  const settle = (version: number, outcome: FeedbackOutcome): FeedbackStep | null => {
    if (outcome.kind === 'replaced') { setReplaced(version); actions?.reload(); return null }
    if (outcome.kind === 'own') { void log.mark(facilityId, version, 'own'); return null }
    if (outcome.kind === 'unknown') return { phase: 'unknown' }
    return { phase: 'failed', reason: outcome.reason, retry: outcome.retry }
  }

  const confirm = async () => {
    if (reportVersion === null || !actions) return
    const version = reportVersion
    setConfirmStep({ version, step: { phase: 'saving' } })
    try {
      await actions.confirm(version)
    } catch (error) {
      setConfirmStep(null)
      if (!(error instanceof ApiError)) throw error
      const step = settle(version, confirmOutcome(error))
      if (step) setConfirmStep({ version, step })
      return
    }
    await log.mark(facilityId, version, 'confirmed')
    setConfirmStep(null)
    setReplaced(null)
  }

  // A thanks is claimed before it is sent, so a lost answer or another tab cannot send it twice.
  const thank = async () => {
    if (reportVersion === null || !actions) return
    const version = reportVersion
    if (!await log.claim(facilityId, version, 'thanked')) return
    setThanksStep({ version, step: { phase: 'saving' } })
    try {
      await actions.count(version, 'thanks')
    } catch (error) {
      setThanksStep(null)
      const outcome = error instanceof ApiError ? thanksOutcome(error) : null
      if (outcome?.kind !== 'unknown') await log.unmark(facilityId, version, 'thanked')
      if (!outcome) throw error
      const step = settle(version, outcome)
      if (step) setThanksStep({ version, step })
      return
    }
    setThanksStep(null)
    setReplaced(null)
  }

  return {
    /** The report that can be confirmed and thanked; null when there is none, or it cannot be saved. */
    reportVersion,
    done,
    own,
    confirming: confirmStep?.version === reportVersion ? confirmStep.step : null,
    thanking: thanksStep?.version === reportVersion ? thanksStep.step : null,
    /** A send found the report no longer current, and the newest one is loading. */
    loadingNewer: replaced !== null && replaced === reportVersion,
    /** The newest report arrived after a send found the shown one no longer current. */
    justUpdated: replaced !== null && replaced !== reportVersion,
    confirm,
    thank,
    reload: () => actions?.reload(),
  }
}

export type ReportFeedback = ReturnType<typeof useReportFeedback>
