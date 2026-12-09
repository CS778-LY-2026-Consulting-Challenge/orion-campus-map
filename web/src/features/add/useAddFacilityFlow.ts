import { useReducer } from 'react'
import type { FacilityType, PickedLocation } from '../../shared/types'
import type { AddEntry as Entry } from './AddLocationSheet'

export type AddFacilityFlow = { phase: 'closed' } | {
  phase: 'open'
  entry: Entry
  type: FacilityType | null
  location: PickedLocation | null
  locked: boolean
}
type Event =
  | { type: 'start'; entry: Entry; location: PickedLocation | null }
  | { type: 'close' }
  | { type: 'chooseType'; facilityType: FacilityType | null }
  | { type: 'pick'; location: PickedLocation | null }
  | { type: 'lock'; locked: boolean }

export function addFacilityFlow(state: AddFacilityFlow, event: Event): AddFacilityFlow {
  if (event.type === 'start') return { phase: 'open', entry: event.entry, location: event.location, type: null, locked: false }
  if (event.type === 'close') return { phase: 'closed' }
  if (state.phase === 'closed') return state
  if (event.type === 'lock') return { ...state, locked: event.locked }
  if (state.locked) return state
  if (event.type === 'chooseType') return { ...state, type: event.facilityType }
  return { ...state, location: event.location }
}

export function useAddFacilityFlow() {
  const [state, dispatch] = useReducer(addFacilityFlow, { phase: 'closed' })
  return {
    adding: state.phase === 'open',
    entry: state.phase === 'open' ? state.entry : 'pick' as Entry,
    type: state.phase === 'open' ? state.type : null,
    location: state.phase === 'open' ? state.location : null,
    locked: state.phase === 'open' && state.locked,
    start: (location: PickedLocation | null, entry: Entry) => dispatch({ type: 'start', location, entry }),
    close: () => dispatch({ type: 'close' }),
    setType: (facilityType: FacilityType | null) => dispatch({ type: 'chooseType', facilityType }),
    pick: (location: PickedLocation | null) => dispatch({ type: 'pick', location }),
    setLocked: (locked: boolean) => dispatch({ type: 'lock', locked }),
  }
}
