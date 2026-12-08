import { describe, expect, it } from 'vitest'
import type { Facility, FacilityState } from '../../shared/types'
import { BASIC_TYPES, guardianHidden, guardianLines, guardianLook, knownTypes, rememberGuardianHidden } from './progress'

const state = (presence: FacilityState['presence'], condition: FacilityState['condition'] = 'unknown'): FacilityState =>
  ({ condition, presence, updatedAt: presence === 'unknown' ? null : '2026-12-08T00:00:00Z' })

const facility = (id: string, extra: Partial<Facility>): Facility => ({
  id, type: 'water', floorId: 'f1', roomId: null, point: [174.7, -36.8], name: id, details: null, state: state('unknown'), ...extra,
})

describe('knownTypes', () => {
  it('counts a type as known when one of its facilities on the floor is marked present or absent', () => {
    const facilities = [
      facility('water-1', { type: 'water', state: state('present', 'working') }),
      facility('mw-1', { type: 'microwave', state: state('absent') }),
      // Unknown presence does not count, even with a known condition.
      facility('wc-1', { type: 'toilet', state: { ...state('unknown'), condition: 'working' } }),
      // Another floor does not count.
      facility('study-1', { type: 'study', floorId: 'f2', state: state('present') }),
    ]
    expect(knownTypes(facilities, 'f1')).toEqual(['water', 'microwave'])
    expect(knownTypes(facilities, 'f2')).toEqual(['study'])
  })

  it('counts each type once and lists them in the floor order', () => {
    const facilities = [
      facility('study-1', { type: 'study', state: state('present') }),
      facility('water-1', { type: 'water', state: state('present') }),
      facility('water-2', { type: 'water', state: state('absent') }),
    ]
    expect(knownTypes(facilities, 'f1')).toEqual(['water', 'study'])
  })

  it('leaves out the demo facilities, so only real reports make a type known', () => {
    const facilities = [
      facility('demo-water-1', { state: state('present', 'working') }),
      facility('demo-mw-1', { type: 'microwave', state: state('absent') }),
      facility('study-1', { type: 'study', state: state('present') }),
    ]
    expect(knownTypes(facilities, 'f1')).toEqual(['study'])
    expect(knownTypes(facilities.slice(0, 2), 'f1')).toHaveLength(0)
  })

  it('updates when a facility is added or its state changes', () => {
    const before = [facility('wc-1', { type: 'toilet' })]
    expect(knownTypes(before, 'f1')).toHaveLength(0)
    const after = [{ ...before[0], state: state('present') }, facility('mw-1', { type: 'microwave', state: state('present') })]
    expect(knownTypes(after, 'f1')).toEqual(['microwave', 'toilet'])
  })
})

describe('guardianLook', () => {
  it('sleeps at 0, wakes at 1, explores at 2 and 3, and shines at 4', () => {
    expect([0, 1, 2, 3, 4].map(guardianLook)).toEqual(['sleeping', 'awake', 'active', 'active', 'shining'])
    expect(BASIC_TYPES).toHaveLength(4)
  })

  it('never says the floor is complete', () => {
    for (const line of Object.values(guardianLines)) expect(line).not.toMatch(/complete|finished|done/i)
  })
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
