// How settled the shown report is (#296, design #295), in words. The server
// decides Uncertain; the app only says how far it is from being settled.
import type { Facility, FacilityState } from '../../shared/types'

/** Other students needed to settle a report: 2 for not working, 3 for not there, none for the rest. */
export function confirmationsNeeded(state: FacilityState): number | null {
  if (state.presence === 'absent') return 3
  return state.condition === 'not-working' ? 2 : null
}

/** One, or many, of a thing: "1 confirmation", "2 confirmations". */
export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

/** The report a student can confirm or thank: one someone made, with its version. Null before anyone reports. */
export function shownReport({ state }: Facility): number | null {
  return state.updatedAt !== null && state.reportVersion != null ? state.reportVersion : null
}

/** "1 of 2 other students confirmed", while a not working or not there report is Uncertain. */
export function confirmationProgress(state: FacilityState): string | null {
  const needed = confirmationsNeeded(state)
  if (needed === null) return null
  const confirmed = Math.min(state.confirmations ?? 0, needed)
  return `${confirmed} of ${needed} other students confirmed`
}

/** What a saved confirmation means for the report: settled, or how many more are needed. */
export function afterConfirming(state: FacilityState): string {
  const needed = confirmationsNeeded(state)
  const missing = needed === null ? 0 : needed - (state.confirmations ?? 0)
  if (!state.uncertain || missing <= 0) return 'Thanks for checking. Your confirmation is saved.'
  return `Your confirmation is saved. ${missing === 1 ? 'One more is needed.' : `${missing} more are needed.`}`
}

/** "12 seen · 1 confirmation · 2 thanks": the shown report's totals. */
export function reportCounts(state: FacilityState): string {
  return [plural(state.seen ?? 0, 'seen', 'seen'), plural(state.confirmations ?? 0, 'confirmation'), plural(state.thanks ?? 0, 'thank', 'thanks')].join(' · ')
}

/** The words on "Still right?": "Yes, still not working". */
export function confirmLabel({ quantity, state }: Facility): string {
  const group = quantity > 1
  if (state.presence === 'absent') return group ? 'Yes, still none here' : 'Yes, still not here'
  if (state.condition === 'working') return group ? 'Yes, all still working' : 'Yes, still working'
  if (state.condition === 'not-working') return 'Yes, still not working'
  return 'Yes, still the same'
}

/** The Uncertain headline: what the one report says, not yet agreed. */
export function uncertainHeadline({ quantity, state }: Facility): string {
  const group = quantity > 1
  if (state.presence === 'absent') return group ? 'Reported none here' : 'Reported not here'
  if (group && state.faultyCount === null) return 'Reported some not working'
  if (group && state.faultyCount !== null && state.faultyCount < quantity) return `Reported ${state.faultyCount} of ${quantity} not working`
  return 'Reported not working'
}
