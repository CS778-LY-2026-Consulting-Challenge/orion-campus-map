import { expect, it } from 'vitest'
import type { Facility, Room } from '../../shared/types'
import { availableCategory, combinedCategory, exploreCategories } from './exploreDestinations'
import { placed } from '../../test/placed'

const room: Room = { id: 'demo/kitchen', floorId: 'demo-0', code: 'D01', name: 'Kitchen', kind: 'food', toiletType: null, ...placed('food'), shape: null, point: [0, 0], details: null }
const facility: Facility = { id: 'microwave', type: 'microwave', floorId: 'demo-0', roomId: room.id, point: [0, 0], name: 'Microwave', details: null, quantity: 8, version: 1, state: { condition: 'unknown', presence: 'unknown', faultyCount: null, updatedAt: null } }

it('counts eight devices as one destination and opens that facility directly', () => {
  const category = exploreCategories([facility], [room])[0]
  expect(category.count).toBe(8)
  expect(category.locations).toHaveLength(1)
  expect(category.locations[0].selection).toEqual({ kind: 'facility', id: facility.id })
})

it('combines records in one room but keeps separate unassigned map positions', () => {
  const records = [facility, { ...facility, id: 'second' }, { ...facility, id: 'hall-a', roomId: null }, { ...facility, id: 'hall-b', roomId: null }]
  const category = exploreCategories(records, [room])[0]
  expect(category.locations).toHaveLength(3)
  expect(category.locations[0].selection).toEqual({ kind: 'room', id: room.id })
  expect(category.locations[0].members).toHaveLength(2)
})

it('does not infer a device from a kitchen or promote restricted rooms', () => {
  const categories = exploreCategories([], [room, { ...room, id: 'restricted', kind: 'study', name: 'Staff only study' }])
  expect(categories.map(category => category.key)).toEqual(['food'])
  expect(categories[0].locations[0].selection).toEqual({ kind: 'room', id: room.id })
})

it('labels recorded inventory rather than floors or destination counts', async () => {
  const { recordedCountLabel } = await import('./exploreDestinations')
  const categories = exploreCategories([facility, { ...facility, id: 'another', floorId: 'demo-1', roomId: null, quantity: 4 }], [room])
  expect(recordedCountLabel(categories[0])).toBe('12 devices')
  expect(categories[0].locations).toHaveLength(2)
  expect(recordedCountLabel(categories.find(category => category.key === 'food')!)).toBe('1 room')
  const water = exploreCategories([{ ...facility, type: 'water', quantity: 2 }], [])[0]
  expect(recordedCountLabel(water)).toBe('2 points')
})

it('merges review tasks of different equipment types at the same location', async () => {
  const { reviewCategory } = await import('./exploreDestinations')
  const result = reviewCategory([facility, { ...facility, id: 'printer', type: 'printer' }], [room])
  expect(result.locations).toHaveLength(1)
  expect(result.locations[0].members).toHaveLength(2)
  expect(result.locations[0].selection).toEqual({ kind: 'room', id: room.id })
})

it('keeps partly working destinations, excludes faulty and missing records, and preserves inventory counts', () => {
  const partial: Facility = { ...facility, state: { ...facility.state, presence: 'present', condition: 'partial', workingCount: 2, faultyCount: 1 } }
  const records: Facility[] = [partial,
    { ...facility, id: 'faulty', roomId: null, state: { ...facility.state, condition: 'not-working', faultyCount: 3 } },
    { ...facility, id: 'missing', roomId: null, state: { ...facility.state, presence: 'absent', condition: 'working' } },
  ]
  const category = exploreCategories(records, [room])[0]
  const available = availableCategory(category, [room])
  expect(available.ids).toEqual([partial.id])
  expect(available.locations[0].selection).toEqual({ kind: 'facility', id: partial.id })
  expect(category.count).toBe(24)
  expect(availableCategory(exploreCategories([facility], [room])[0], [room]).locations).toEqual([])
})

it('combines categories at each location, prioritizes places with all choices and respects the floor scope', () => {
  const floors = [{ id: room.floorId, buildingId: 'demo', name: '0', order: 0, shape: [] }]
  const records: Facility[] = [facility, { ...facility, id: 'printer', type: 'printer' },
    { ...facility, id: 'hall', roomId: null },
    { ...facility, id: 'other-floor', roomId: null, floorId: 'demo-1' },
  ]
  const choice = { roomCategories: [], facilityTypes: ['microwave', 'printer'] as const, onlyWorking: false }
  const category = combinedCategory(records, [room], floors, { ...choice, facilityTypes: [...choice.facilityTypes] })
  expect(category.locations).toHaveLength(2)
  expect(category.locations[0]).toMatchObject({ hasAll: true, selection: { kind: 'room', id: room.id } })
  expect(category.locations[0].members.map(item => item.type)).toEqual(['microwave', 'printer'])
  expect(category.ids).not.toContain('other-floor')
})
