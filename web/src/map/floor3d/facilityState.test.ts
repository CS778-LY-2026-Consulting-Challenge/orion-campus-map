import { describe, expect, it } from 'vitest'
import type { FacilityState } from '../../shared/types'
import { MARKER_STATES, markerState, markerStateIcons, markerStateLabels, markerStateMeanings, stateCounts } from './facilityState'

const state = (condition: FacilityState['condition'], presence: FacilityState['presence']): FacilityState =>
  ({ condition, presence, faultyCount: null, updatedAt: null })

describe('markerState', () => {
  it('shows the reported condition while the facility is there or its presence is unknown', () => {
    expect(markerState(state('working', 'present'))).toBe('working')
    expect(markerState(state('not-working', 'unknown'))).toBe('not-working')
    expect(markerState(state('unknown', 'unknown'))).toBe('unknown')
  })

  it('shows Not there when the facility is reported absent, even if it was last reported working', () => {
    expect(markerState(state('working', 'absent'))).toBe('absent')
    expect(markerState(state('unknown', 'absent'))).toBe('absent')
  })

  it('gives every marker state its own word and its own icon, so colour is never the only cue', () => {
    const states = ['working', 'not-working', 'unknown', 'absent'] as const
    expect(states.map((s) => markerStateLabels[s])).toEqual(['Working', 'Not working', 'Unknown', 'Not there'])
    expect(new Set(states.map((s) => markerStateIcons[s])).size).toBe(states.length)
  })
})

describe('stateCounts', () => {
  it('counts the facilities in each state, in key order, leaving out states with none', () => {
    expect(stateCounts([state('unknown', 'unknown'), state('working', 'present'), state('working', 'absent'), state('working', 'unknown')].map(state => ({ state, quantity: 1 })))).toEqual([
      { state: 'working', count: 2 },
      { state: 'unknown', count: 1 },
      { state: 'absent', count: 1 },
    ])
    expect(stateCounts([])).toEqual([])
  })

  it('uses group quantities so faulty-only observations match their map markers', () => {
    expect(stateCounts([
      { quantity: 8, state: { ...state('not-working', 'present'), faultyCount: 2 } },
      { quantity: 8, state: { ...state('not-working', 'present'), faultyCount: 8 } },
      { quantity: 8, state: { ...state('partial', 'present'), faultyCount: 2, workingCount: 6 } },
    ])).toEqual([{ state: 'partial', count: 1 }, { state: 'faulty', count: 1 }, { state: 'not-working', count: 1 }])
  })
})

it('explains every state in the key, and Unknown says there are no reports rather than a date', () => {
  for (const s of MARKER_STATES) expect(markerStateMeanings[s]).toBeTruthy()
  expect(markerStateMeanings.unknown).toBe('No reports yet')
})

it('uses separate markers for confirmed partial availability and faulty-only observations', () => {
  expect(markerState({ ...state('partial', 'present'), workingCount: 6, faultyCount: 2 }, 8)).toBe('partial')
  expect(markerState({ ...state('not-working', 'present'), faultyCount: 2 }, 8)).toBe('faulty')
  expect(markerState({ ...state('not-working', 'present'), faultyCount: 8 }, 8)).toBe('not-working')
})
