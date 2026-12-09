// What a facility's marker on the 3D floor says about it (#156, design in #94).
// Each marker shows one state as a badge, with an icon and a word as well as a
// colour. The details card still shows condition and presence separately.
import type { IconName } from '../../shared/brand'
import type { Facility, FacilityState, FacilityType } from '../../shared/types'

export type MarkerState = 'working' | 'partial' | 'faulty' | 'not-working' | 'unknown' | 'absent'

/** A facility reported as not there shows "Not there", whatever its last condition; otherwise its condition. */
export function markerState(state: FacilityState, quantity = 1): MarkerState {
  if (state.presence === 'absent') return 'absent'
  if (state.condition === 'not-working' && quantity > 1 && (state.faultyCount === null || state.faultyCount < quantity)) return 'faulty'
  return state.condition
}

export const markerStateLabels: Record<MarkerState, string> = {
  working: 'Working',
  partial: 'Partly available',
  faulty: 'Some faulty · rest unconfirmed',
  'not-working': 'Not working',
  unknown: 'Unknown',
  absent: 'Not there',
}

export const markerStateIcons: Record<MarkerState, IconName> = {
  working: 'working',
  partial: 'partial',
  faulty: 'uncertain',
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
  partial: 'Some were checked and work; see the card for counts',
  faulty: 'Some were found faulty; the rest were not checked',
  'not-working': 'Reported not working',
  unknown: 'No reports yet',
  absent: 'Reported as not there',
}

export const MARKER_STATES: MarkerState[] = ['working', 'partial', 'faulty', 'not-working', 'unknown', 'absent']

/** How many facilities show each state, in key order, leaving out states with none. */
export function stateCounts(facilities: Pick<Facility, 'state' | 'quantity'>[]): { state: MarkerState; count: number }[] {
  return MARKER_STATES
    .map((state) => ({ state, count: facilities.filter((facility) => markerState(facility.state, facility.quantity) === state).length }))
    .filter(({ count }) => count > 0)
}
