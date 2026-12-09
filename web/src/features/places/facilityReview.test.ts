import { expect, it } from 'vitest'
import type { Facility } from '../../shared/types'
import { facilityReviewGroups, facilityReviewReason, REVIEW_AFTER_MS, sameHighlightedFacilities } from './facilityReview'

const now = Date.parse('2026-12-08T12:00:00Z')
const record = (id: string, age: number): Facility => ({ id, type: 'microwave', name: 'Microwave', floorId: 'test-0', roomId: null,
  point: [0, 0], details: null, quantity: 1, version: 1, state: { faultyCount: null, presence: 'present', condition: 'working', updatedAt: new Date(now - age).toISOString() } })

it('requires more than 24 hours, including reports one millisecond beyond the boundary', () => {
  expect(facilityReviewReason(record('recent', REVIEW_AFTER_MS - 1), now)).toBeNull()
  expect(facilityReviewReason(record('boundary', REVIEW_AFTER_MS), now)).toBeNull()
  expect(facilityReviewReason(record('old', REVIEW_AFTER_MS + 1), now)).toBe('overdue')
})
it('separates unknown records from overdue targets', () => {
  const recent = record('recent', 1)
  const old = record('old', REVIEW_AFTER_MS * 2)
  const unknown = { ...recent, id: 'unknown', quantity: 1, version: 1, state: { faultyCount: null, presence: 'unknown' as const, condition: 'unknown' as const, updatedAt: null } }
  const groups = facilityReviewGroups([recent, old, unknown], now)
  expect(groups.overdue.map(({ id }) => id)).toEqual(['old'])
  expect(groups.unknown.map(({ id }) => id)).toEqual(['unknown'])
})
it('includes an old incomplete report in overdue without counting it twice', () => {
  const old = record('old', REVIEW_AFTER_MS + 1)
  const groups = facilityReviewGroups([{ ...old, state: { ...old.state, condition: 'unknown' } }], now)
  expect(groups.overdue).toHaveLength(1)
  expect(groups.unknown).toHaveLength(0)
})
it('only activates an exact highlight selection and clears it when a fresh report arrives', () => {
  expect(sameHighlightedFacilities(['old-1', 'old-2'], ['old-2', 'old-1'])).toBe(true)
  expect(sameHighlightedFacilities(['old-1'], ['old-1', 'recent'])).toBe(false)
  expect(sameHighlightedFacilities([], [])).toBe(false)
  expect(facilityReviewGroups([record('updated', 0)], now).overdue).toHaveLength(0)
})

it('keeps a fresh partial report in need of checking while some units remain untested', () => {
  const partial: Facility = { ...record('partial', 1), quantity: 8,
    state: { ...record('partial', 1).state, condition: 'partial', workingCount: 6, faultyCount: 0 } }
  expect(facilityReviewReason(partial, now)).toBe('unknown')
  expect(facilityReviewReason({ ...partial, state: { ...partial.state, faultyCount: 2 } }, now)).toBeNull()
})
