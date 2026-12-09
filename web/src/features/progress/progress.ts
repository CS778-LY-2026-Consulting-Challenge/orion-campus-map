import type { Facility } from '../../shared/types'
import { facilityReviewReason } from '../places/facilityReview'

/** Freshness of recorded facilities, never a claim that a floor is fully mapped. */
export function floorInformation(facilities: Facility[], floorId: string, now: number) {
  const recorded = facilities.filter((facility) => facility.floorId === floorId)
  const recentlyChecked: Facility[] = []
  const needsCheck: Facility[] = []
  for (const facility of recorded) {
    if (facilityReviewReason(facility, now)) needsCheck.push(facility)
    else recentlyChecked.push(facility)
  }
  return { recorded, recentlyChecked, needsCheck }
}

export type GuardianLook = 'sleeping' | 'awake' | 'active' | 'shining'

export function guardianLook(recorded: number, recentlyChecked: number): GuardianLook {
  if (recorded === 0) return 'sleeping'
  if (recentlyChecked === 0) return 'awake'
  return recentlyChecked === recorded ? 'shining' : 'active'
}

const HIDDEN_KEY = 'orion.guardianHidden'

/** Whether the person hid the guardian on this device. Storage can be missing or blocked; then it shows. */
export function guardianHidden(storage: Storage | null = deviceStorage()) {
  try {
    return storage?.getItem(HIDDEN_KEY) === '1'
  } catch {
    return false
  }
}

export function rememberGuardianHidden(hidden: boolean, storage: Storage | null = deviceStorage()) {
  try {
    if (hidden) storage?.setItem(HIDDEN_KEY, '1')
    else storage?.removeItem(HIDDEN_KEY)
  } catch {
    // Not remembered on this device; the choice still holds until the page reloads.
  }
}

function deviceStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/** One action per destination, even when it contains several equipment records. */
export function guardianInformation(facilities: Facility[], now: number) {
  const needsCheck = facilities.filter(facility => facilityReviewReason(facility, now) !== null)
  const places = new Map<string, Set<'unknown' | 'overdue'>>()
  for (const facility of needsCheck) {
    const key = `${facility.floorId}:${facility.roomId ?? facility.id}`
    const reasons = places.get(key) ?? new Set<'unknown' | 'overdue'>()
    reasons.add(facilityReviewReason(facility, now)!)
    places.set(key, reasons)
  }
  // An unconfirmed destination takes priority so a place is never counted twice.
  const unknown = [...places.values()].filter(reasons => reasons.has('unknown')).length
  const overdue = places.size - unknown
  const state = facilities.length === 0 ? 'empty' : places.size === 0 ? 'current' : unknown > 0 ? 'unconfirmed' : 'overdue'
  const look: GuardianLook = state === 'empty' ? 'sleeping' : state === 'current' ? 'shining' : state === 'overdue' ? 'active' : 'awake'
  const message = state === 'empty' ? 'No facility records yet'
    : state === 'current' ? 'Recorded information is up to date'
    : [unknown > 0 ? `${unknown} to confirm` : '', overdue > 0 ? `${overdue} to update` : ''].filter(Boolean).join(' · ')
  return { state, look, message, unknown, overdue, needsCheck, locations: places.size }
}
