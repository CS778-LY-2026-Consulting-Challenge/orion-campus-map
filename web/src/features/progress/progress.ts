import type { Facility } from '../../shared/types'
import { isDemo } from '../places/demoFacilities'
import { facilityReviewReason } from '../places/facilityReview'

/** Freshness of recorded facilities, never a claim that a floor is fully mapped. */
export function floorInformation(facilities: Facility[], floorId: string, now: number) {
  const recorded = facilities.filter((facility) => facility.floorId === floorId && !isDemo(facility))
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
