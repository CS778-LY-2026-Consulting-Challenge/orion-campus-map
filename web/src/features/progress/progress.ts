// Floor progress and the floor guardian (#177, #179). Each floor shows how many
// of the four basic facility types are known ("Basics known x/4"). A type is
// known when a facility of that type on the floor is marked present or absent.
// The guardian's look follows that number. Nothing here says a floor is
// complete: four known types means the basics are known, not that the floor is done.
import type { Facility, FacilityType } from '../../shared/types'
import { isDemo } from '../places/demoFacilities'

/** The four basic facility types, in the order the floor shows them. */
export const BASIC_TYPES: FacilityType[] = ['water', 'microwave', 'toilet', 'study']

/**
 * The basic types known on a floor, in the order of BASIC_TYPES. Only real
 * reports count (#78): a made-up demo facility never makes a type known, so the
 * guardian stays asleep until someone reports what the floor has.
 */
export function knownTypes(facilities: Facility[], floorId: string): FacilityType[] {
  const known = new Set(facilities
    .filter((f) => f.floorId === floorId && !isDemo(f) && f.state.presence !== 'unknown')
    .map((f) => f.type))
  return BASIC_TYPES.filter((t) => known.has(t))
}

export type GuardianLook = 'sleeping' | 'awake' | 'active' | 'shining'

/** Sleeping for 0 known types, awake for 1, active for 2 or 3, shining for 4 (#178). */
export function guardianLook(known: number): GuardianLook {
  if (known <= 0) return 'sleeping'
  if (known === 1) return 'awake'
  if (known < BASIC_TYPES.length) return 'active'
  return 'shining'
}

/** One line for each look, after the #178 captions. None of them says the floor is complete. */
export const guardianLines: Record<GuardianLook, string> = {
  sleeping: 'Resting until someone reports what this floor has.',
  awake: 'Waking up: the first basic is known here.',
  active: 'Exploring: more basics are known here.',
  shining: 'All four basics are known here. Things change, so keep reporting.',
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
