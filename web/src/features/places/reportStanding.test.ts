import { expect, it } from 'vitest'
import type { Facility, FacilityState } from '../../shared/types'
import { afterConfirming, confirmationProgress, confirmLabel, reportCounts, shownReport, uncertainHeadline } from './reportStanding'

const state = (values: Partial<FacilityState>): FacilityState => ({ condition: 'not-working', presence: 'present', faultyCount: 1, updatedAt: '2026-12-15T01:00:00Z', reportVersion: 4, confirmations: 0, uncertain: true, seen: 0, thanks: 0, ...values })
const facility = (values: Partial<FacilityState>, quantity = 1): Facility => ({ id: 'f1', type: 'printer', floorId: 'D-0', roomId: null, point: [0, 0], name: 'Printer', details: null, quantity, version: 4, state: state(values) })

it('counts other students towards 2 for not working and 3 for not there; the reporter never counts', () => {
  expect(confirmationProgress(state({}))).toBe('0 of 2 other students confirmed')
  expect(confirmationProgress(state({ confirmations: 1 }))).toBe('1 of 2 other students confirmed')
  expect(confirmationProgress(state({ condition: 'unknown', presence: 'absent', faultyCount: null, confirmations: 2 }))).toBe('2 of 3 other students confirmed')
  expect(confirmationProgress(state({ condition: 'working', faultyCount: 0, uncertain: false }))).toBeNull()
})

it('says how many more confirmations an Uncertain report needs', () => {
  expect(afterConfirming(state({ confirmations: 1 }))).toBe('Your confirmation is saved. One more is needed.')
  expect(afterConfirming(state({ presence: 'absent', condition: 'unknown', confirmations: 1 }))).toBe('Your confirmation is saved. 2 more are needed.')
  expect(afterConfirming(state({ confirmations: 2, uncertain: false }))).toBe('Thanks for checking. Your confirmation is saved.')
})

it('writes the totals with singular and plural words', () => {
  expect(reportCounts(state({ seen: 12, confirmations: 1, thanks: 2 }))).toBe('12 seen · 1 confirmation · 2 thanks')
  expect(reportCounts(state({ seen: 1, confirmations: 0, thanks: 1 }))).toBe('1 seen · 0 confirmations · 1 thank')
})

it('offers nothing to confirm before anyone reports', () => {
  expect(shownReport(facility({ updatedAt: null, reportVersion: null }))).toBeNull()
  expect(shownReport(facility({}))).toBe(4)
})

it('names what is being confirmed', () => {
  expect(confirmLabel(facility({}))).toBe('Yes, still not working')
  expect(confirmLabel(facility({ condition: 'working', faultyCount: 0 }))).toBe('Yes, still working')
  expect(confirmLabel(facility({ condition: 'unknown', presence: 'absent', faultyCount: null }))).toBe('Yes, still not here')
  expect(uncertainHeadline(facility({ faultyCount: 2 }, 8))).toBe('Reported 2 of 8 not working')
  expect(uncertainHeadline(facility({ condition: 'unknown', presence: 'absent', faultyCount: null }))).toBe('Reported not here')
})
