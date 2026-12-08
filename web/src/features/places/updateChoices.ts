// Updating a facility's state from its card in one tap (#146, design in #141).
import { ApiError, newRequestId } from '../../api/facilities'
import type { StateChange } from '../../shared/types'

export type UpdateChoice = 'working' | 'not-working' | 'absent'

/**
 * The answers to "Is it working right now?". Seeing it working or not working
 * also means it is there. The design's "Not sure" is left out: saving it would
 * replace what someone else reported with Unknown.
 */
export const UPDATE_CHOICES: { choice: UpdateChoice; label: string; change: StateChange }[] = [
  { choice: 'working', label: 'Working', change: { condition: 'working', presence: 'present' } },
  { choice: 'not-working', label: 'Not working', change: { condition: 'not-working', presence: 'present' } },
  { choice: 'absent', label: 'Not there', change: { presence: 'absent' } },
]

export type UpdateStatus =
  | { phase: 'idle' }
  | { phase: 'saving' | 'saved'; choice: UpdateChoice }
  /**
   * The choice and its request ID are kept, so Retry sends the same save
   * again, and the server saves it once even if the first try got through.
   */
  | { phase: 'failed'; choice: UpdateChoice; requestId: string; reason: string }

/**
 * Saves one choice and reports each step: Saving, then Saved or Not saved.
 * A new choice gets a new request ID; Retry passes the failed one's.
 */
export async function saveChoice(
  choice: UpdateChoice,
  save: (change: StateChange, requestId: string) => Promise<void>,
  report: (status: UpdateStatus) => void,
  requestId: string = newRequestId(),
) {
  const { change } = UPDATE_CHOICES.find((item) => item.choice === choice)!
  report({ phase: 'saving', choice })
  try {
    await save(change, requestId)
  } catch (error) {
    if (!(error instanceof ApiError)) throw error
    const reason = error.kind === 'offline' ? 'Check your connection and try again.' : error.message
    report({ phase: 'failed', choice, requestId, reason })
    return
  }
  report({ phase: 'saved', choice })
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
