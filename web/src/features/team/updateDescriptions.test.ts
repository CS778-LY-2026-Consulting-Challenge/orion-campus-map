import { expect, it } from 'vitest'
import { ApiError } from '../../api/facilities'
import type { FacilityUpdate } from '../../shared/types'
import { canUndo, describeUpdate, isDecision, teamErrorMessage } from './updateDescriptions'

// Made-up updates; not real records.
const unknown = { condition: 'unknown', presence: 'unknown', faultyCount: null, workingCount: null } as const
const working = { condition: 'working', presence: 'present', faultyCount: 0, workingCount: null } as const
const update = (extra: Partial<FacilityUpdate>): FacilityUpdate => ({
  id: '1', facilityId: 'f1', facilityName: 'Printer', kind: 'state', previous: unknown, next: working,
  by: 'student', at: '2026-12-11T00:00:00Z', ...extra,
})

it('says what each kind of update did', () => {
  expect(describeUpdate(update({ kind: 'added', previous: null, next: unknown }))).toEqual({ action: 'Added', detail: 'Usage not checked' })
  expect(describeUpdate(update({ kind: 'state' }))).toEqual({ action: 'Usage reported', detail: 'Usage not checked → Working' })
  expect(describeUpdate(update({ kind: 'moved' })).action).toBe('Moved')
  expect(describeUpdate(update({ kind: 'edited' })).action).toBe('Information corrected')
  expect(describeUpdate(update({ kind: 'removed', next: null }))).toEqual({ action: 'Removed from the map', detail: null })
})

it('says what an undo put back, or that it took the facility off the map', () => {
  expect(describeUpdate(update({ kind: 'undo', previous: working, next: unknown }))).toEqual({ action: 'Undone by the team', detail: 'Back to Usage not checked' })
  expect(describeUpdate(update({ kind: 'undo', previous: unknown, next: null }))).toEqual({ action: 'Undone by the team', detail: 'Taken off the map' })
})

it('puts counts and absence in words', () => {
  const detail = (next: FacilityUpdate['next']) => describeUpdate(update({ kind: 'added', previous: null, next })).detail
  expect(detail({ condition: 'partial', presence: 'present', faultyCount: 1, workingCount: 2 })).toBe('Partly available · 2 working')
  expect(detail({ condition: 'not-working', presence: 'present', faultyCount: 3, workingCount: null })).toBe('3 not working')
  expect(detail({ condition: 'not-working', presence: 'present', faultyCount: null, workingCount: null })).toBe('Not working')
  expect(detail({ condition: 'unknown', presence: 'absent', faultyCount: null, workingCount: null })).toBe('Not here')
})

it("says what the team decided on", () => {
  expect(describeUpdate(update({ kind: 'approved', change: 'edited', by: 'team' }))).toEqual({ action: 'Approved', detail: 'Correction' })
  expect(describeUpdate(update({ kind: 'approved', change: 'removed', next: null, by: 'team' }))).toEqual({ action: 'Approved', detail: 'Removal' })
  expect(describeUpdate(update({ kind: 'rejected', change: 'added', next: null, by: 'team' }))).toEqual({ action: 'Rejected', detail: 'New facility' })
  expect(isDecision(update({ kind: 'rejected', change: 'added' }))).toBe(true)
  expect(isDecision(update({ kind: 'state', change: null }))).toBe(false)
})

it('offers undo for every update except an undo', () => {
  expect(canUndo(update({ kind: 'state' }))).toBe(true)
  expect(canUndo(update({ kind: 'undo' }))).toBe(false)
})

it('explains a refused passphrase, a blocked undo and a lost connection', () => {
  expect(teamErrorMessage(new ApiError('rejected', 'Unauthorized', 401))).toBe('That passphrase is not right. Check it with the team and try again.')
  expect(teamErrorMessage(new ApiError('rejected', 'This facility has a newer update. Undo that one first.', 409))).toBe('This facility has a newer update. Undo that one first.')
  expect(teamErrorMessage(new ApiError('offline', 'Could not reach the server.'))).toBe('Could not reach the server. Check your connection and try again.')
})
