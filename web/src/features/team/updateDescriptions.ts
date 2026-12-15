// The team's recent-updates list (#148, #151): each update in words, and what
// the team is told when the server refuses.
import { ApiError } from '../../api/facilities'
import type { FacilityUpdate } from '../../shared/types'

type StateValues = NonNullable<FacilityUpdate['next']>

const actions: Record<FacilityUpdate['kind'], string> = {
  added: 'Added',
  state: 'Usage reported',
  moved: 'Moved',
  edited: 'Information corrected',
  removed: 'Removed from the map',
  undo: 'Undone by the team',
  approved: 'Approved',
  rejected: 'Rejected',
}

/** What the team decided on, after "Approved" or "Rejected". */
const decided: Record<NonNullable<FacilityUpdate['change']>, string> = {
  added: 'New facility',
  edited: 'Correction',
  removed: 'Removal',
}

/** A saved state in a few words. The list has no total, so counts stand alone. */
function stateWords({ condition, presence, faultyCount, workingCount }: StateValues) {
  if (presence === 'absent') return 'Not here'
  if (condition === 'working') return 'Working'
  if (condition === 'partial') return `Partly available · ${workingCount ?? 0} working`
  if (condition === 'not-working') return faultyCount === null ? 'Not working' : `${faultyCount} not working`
  return 'Usage not checked'
}

/** What an update did, and the state it changed, if that helps decide whether to undo it. */
export function describeUpdate({ kind, previous, next, change }: FacilityUpdate): { action: string; detail: string | null } {
  const action = actions[kind]
  if (kind === 'undo') return { action, detail: next ? `Back to ${stateWords(next)}` : 'Taken off the map' }
  if (kind === 'added') return { action, detail: next && stateWords(next) }
  if (kind === 'state' && previous && next) return { action, detail: `${stateWords(previous)} → ${stateWords(next)}` }
  return { action, detail: change ? decided[change] : null }
}

/** An undo cannot itself be undone; the server refuses other repeats with a message. */
export const canUndo = (update: FacilityUpdate) => update.kind !== 'undo'

/** The team's decision on a waiting change. Undone, the change waits for a check again. */
export const isDecision = (update: FacilityUpdate) => update.kind === 'approved' || update.kind === 'rejected'

export function teamErrorMessage(error: ApiError) {
  if (error.kind === 'offline') return 'Could not reach the server. Check your connection and try again.'
  if (error.status === 401) return 'That passphrase is not right. Check it with the team and try again.'
  return error.message
}
