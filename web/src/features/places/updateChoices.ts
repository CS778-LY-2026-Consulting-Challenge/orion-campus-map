// Updating what a facility or group is like now (#146, design handoff v1.0):
// one short card, all working or some not working, with "none here" kept
// apart. The latest report replaces the one before; counts are not added up.
import { ApiError, canRetry, newRequestId } from '../../api/facilities'
import type { Facility, StateChange } from '../../shared/types'

export type UsageChoice = 'working' | 'partial' | 'all-faulty' | 'not-working' | 'absent'

/**
 * The report a choice makes. Seeing them working or not working also means
 * they are there. Not working always counts how many: one alone, or the
 * number found in a group. There is no "not checked" report: closing the card
 * sends nothing, so nobody's report is replaced with Unknown.
 */
export function reportFor(choice: Exclude<UsageChoice, 'partial'>, faultyCount: number): StateChange {
  if (choice === 'working') return { condition: 'working', presence: 'present', faultyCount: 0 }
  if (choice === 'not-working' || choice === 'all-faulty') return { condition: 'not-working', presence: 'present', faultyCount }
  return { condition: 'unknown', presence: 'absent', faultyCount: null }
}

export type UpdateStatus =
  | { phase: 'idle' | 'saving' | 'saved' }
  /**
   * A save that got no clear answer keeps its report, version and request ID,
   * so Retry sends the same save again and the server saves it once. A save
   * the server refused (retry false) saved nothing.
   */
  | { phase: 'failed'; change: StateChange; version: number; requestId: string; reason: string; retry: boolean }

export type SaveReport = (change: StateChange, version: number, requestId: string) => Promise<void>

/** Saves one report and reports each step: Saving, then Saved or Not saved. Retry passes the failed save's request ID. */
export async function saveReport(change: StateChange, version: number, save: SaveReport, report: (status: UpdateStatus) => void,
  requestId: string = newRequestId()) {
  report({ phase: 'saving' })
  try {
    await save(change, version, requestId)
  } catch (error) {
    if (!(error instanceof ApiError)) throw error
    const reason = error.kind === 'offline' ? 'Check your connection and try again.' : error.message
    report({ phase: 'failed', change, version, requestId, reason, retry: canRetry(error) })
    return
  }
  report({ phase: 'saved' })
}

/**
 * What the latest report says, in words: a headline, and for a group with
 * some not working, a reminder that the rest are not known to work.
 */
export function reportSummary({ quantity, state }: Facility): { headline: string; rest: string | null } {
  const group = quantity > 1
  if (state.presence === 'absent') return { headline: group ? 'None found here' : 'Not found here', rest: null }
  if (state.condition === 'working') return { headline: group ? `All ${quantity} working` : 'Working', rest: null }
  if (state.condition === 'partial') {
    const working = state.workingCount ?? 0
    const faulty = state.faultyCount ?? 0
    const unknown = quantity - working - faulty
    return { headline: `Partly available · ${working} of ${quantity} working`,
      rest: [faulty > 0 ? `${faulty} not working` : null, unknown > 0 ? `${unknown} not checked` : null].filter(Boolean).join(' · ') }
  }
  if (state.condition === 'not-working') {
    if (!group) return { headline: 'Not working', rest: null }
    if (state.faultyCount === quantity) return { headline: `None of the ${quantity} working`, rest: null }
    return state.faultyCount === null
      ? { headline: 'Some not working', rest: null }
      : { headline: `${state.faultyCount} of ${quantity} not working`, rest: 'The rest are not confirmed' }
  }
  return { headline: 'Usage not checked yet', rest: null }
}

const MINUTE = 60_000

/** Relative report age: minutes, hours, then days and remaining hours. */
export function updatedLabel(updatedAt: string, now: number) {
  const age = now - Date.parse(updatedAt)
  if (age < MINUTE) return 'just now'
  const minutes = Math.floor(age / MINUTE)
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  const remainingHours = hours % 24
  const dayLabel = `${days} day${days === 1 ? '' : 's'}`
  const hourLabel = remainingHours ? ` ${remainingHours} hour${remainingHours === 1 ? '' : 's'}` : ''
  return `${dayLabel}${hourLabel} ago`
}
