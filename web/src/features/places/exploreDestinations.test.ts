import { expect, it } from 'vitest'
import type { Facility, Room } from '../../shared/types'
import { exploreCategories } from './exploreDestinations'

const room: Room = { id: 'demo/kitchen', floorId: 'demo-0', code: 'D01', name: 'Kitchen', kind: 'food', toiletType: null, shape: null, point: [0, 0], details: null }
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
