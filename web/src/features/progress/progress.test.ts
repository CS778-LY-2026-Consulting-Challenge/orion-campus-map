import { describe, expect, it } from 'vitest'
import { REVIEW_AFTER_MS } from '../places/facilityReview'
import type { Facility } from '../../shared/types'
import { floorInformation, guardianHidden, guardianLook, rememberGuardianHidden } from './progress'

const now = Date.parse('2026-12-08T00:00:00Z')
const facility = (id: string, extra: Partial<Facility> = {}): Facility => ({
  id, type: 'water', floorId: 'f1', roomId: null, point: [0, 0], name: id, details: null,
  quantity: 1, version: 1, state: { faultyCount: null, presence: 'present', condition: 'working', updatedAt: new Date(now).toISOString() }, ...extra,
})

it('counts individual records including Other, without a category-completion target', () => {
  const result = floorInformation([facility('one'), facility('two'), facility('printer', { type: 'other' }), facility('other-floor', { floorId: 'f2' })], 'f1', now)
  expect(result.recorded).toHaveLength(3)
  expect(result.recentlyChecked).toHaveLength(3)
  expect(result.needsCheck).toHaveLength(0)
})
it('asks for a check when a record is stale or either required state is unknown', () => {
  const records = [
    facility('old', { quantity: 1, version: 1, state: { faultyCount: null, presence: 'present', condition: 'working', updatedAt: new Date(now - REVIEW_AFTER_MS - 1).toISOString() } }),
    facility('unknown', { quantity: 1, version: 1, state: { faultyCount: null, presence: 'unknown', condition: 'working', updatedAt: new Date(now).toISOString() } }),
    facility('new', { quantity: 1, version: 1, state: { faultyCount: null, presence: 'unknown', condition: 'unknown', updatedAt: null } }),
    facility('condition', { quantity: 1, version: 1, state: { faultyCount: null, presence: 'present', condition: 'unknown', updatedAt: new Date(now).toISOString() } }),
  ]
  expect(floorInformation(records, 'f1', now).needsCheck.map((record) => record.id)).toEqual(['old', 'unknown', 'new', 'condition'])
})
it('accepts a recent absence report and includes reports at the 24-hour boundary', () => {
  const result = floorInformation([facility('absent', { quantity: 1, version: 1, state: { faultyCount: null, presence: 'absent', condition: 'unknown', updatedAt: new Date(now).toISOString() } }), facility('boundary', { quantity: 1, version: 1, state: { faultyCount: null, presence: 'present', condition: 'not-working', updatedAt: new Date(now - REVIEW_AFTER_MS).toISOString() } })], 'f1', now)
  expect(result.recentlyChecked).toHaveLength(2)
})
it('changes the guardian with record freshness rather than collecting four types', () => {
  expect(guardianLook(0, 0)).toBe('sleeping')
  expect(guardianLook(3, 0)).toBe('awake')
  expect(guardianLook(3, 1)).toBe('active')
  expect(guardianLook(1, 1)).toBe('shining')
})

describe('hiding the guardian', () => {
  const memory = (): Storage => {
    const items = new Map<string, string>()
    return {
      get length() { return items.size },
      clear: () => items.clear(),
      getItem: (k) => items.get(k) ?? null,
      key: (i) => [...items.keys()][i] ?? null,
      removeItem: (k) => { items.delete(k) },
      setItem: (k, v) => { items.set(k, v) },
    }
  }

  it('remembers the choice on the device, and shows the guardian when storage is unavailable', () => {
    const storage = memory()
    expect(guardianHidden(storage)).toBe(false)
    rememberGuardianHidden(true, storage)
    expect(guardianHidden(storage)).toBe(true)
    rememberGuardianHidden(false, storage)
    expect(guardianHidden(storage)).toBe(false)
    expect(guardianHidden(null)).toBe(false)
  })
})

it('separates unconfirmed and expired destinations without counting one room twice', async () => {
  const { guardianInformation } = await import('./progress')
  const unknown = facility('unknown', { roomId: 'shared', quantity: 8, state: { condition: 'unknown', presence: 'unknown', faultyCount: null, updatedAt: null } })
  const old = facility('old', { roomId: 'shared', state: { ...facility('base').state, updatedAt: new Date(now - REVIEW_AFTER_MS - 1).toISOString() } })
  const otherOld = { ...old, id: 'other-old', roomId: 'different' }
  const result = guardianInformation([unknown, old, otherOld], now)
  expect(result.unknown).toBe(1)
  expect(result.overdue).toBe(1)
  expect(result.locations).toBe(2)
  expect(result.needsCheck).toHaveLength(3)
  expect(result.message).toBe('1 to confirm · 1 to update')
})
