// What a facility's marker on the 3D floor says about it (#156, design in #94).
// Each marker shows one state as a badge, with an icon and a word as well as a
// colour. The details card still shows condition and presence separately.
import type { IconName } from '../../shared/brand'
import type { FacilityState, FacilityType } from '../../shared/types'

export type MarkerState = 'working' | 'not-working' | 'unknown' | 'absent'

/** A facility reported as not there shows "Not there", whatever its last condition; otherwise its condition. */
export function markerState(state: FacilityState): MarkerState {
  return state.presence === 'absent' ? 'absent' : state.condition
}

export const markerStateLabels: Record<MarkerState, string> = {
  working: 'Working',
  'not-working': 'Not working',
  unknown: 'Unknown',
  absent: 'Not there',
}

export const markerStateIcons: Record<MarkerState, IconName> = {
  working: 'working',
  'not-working': 'notWorking',
  unknown: 'unknown',
  absent: 'absent',
}

export const facilityTypeIcons: Record<FacilityType, IconName> = {
  microwave: 'microwave',
  printer: 'printer',
  vending: 'vending',
  water: 'water',
  other: 'other',
}

/** What each state means, for the key (#157). Unknown never has a date. */
export const markerStateMeanings: Record<MarkerState, string> = {
  working: 'Last reported working',
  'not-working': 'Reported not working',
  unknown: 'No reports yet',
  absent: 'Reported as not there',
}

export const MARKER_STATES: MarkerState[] = ['working', 'not-working', 'unknown', 'absent']

/** How many facilities show each state, in key order, leaving out states with none. */
export function stateCounts(states: FacilityState[]): { state: MarkerState; count: number }[] {
  return MARKER_STATES
    .map((state) => ({ state, count: states.filter((s) => markerState(s) === state).length }))
    .filter(({ count }) => count > 0)
}
