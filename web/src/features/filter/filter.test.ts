import { describe, expect, it } from 'vitest'
import type { BuildingData, Facility, Room } from '../../shared/types'
import { isRestricted, MAP_ROOM_CATEGORIES } from '../../shared/placeEligibility'
import { PLACE_GROUPS } from '../../shared/placeCategories'
import { NO_FILTER, chosenCount, countByFloor, filterPlaces, listedFacilities, matchedFacilityIds, matchedRoomIds, placeName, toggled, type FilterChoice } from './filter'
import { placed } from '../../test/placed'

const room = (id: string, floorId: string, extra: Partial<Room> = {}): Room => ({
  id: `${floorId}/${id}`, floorId, code: id, name: 'Room', kind: 'teaching', toiletType: null, ...placed('teaching'), shape: null, point: [174.7, -36.8], details: null, ...extra,
})

const building: BuildingData = {
  building: { id: 'b', code: 'D01', name: 'Demo Hall', entranceFloorId: 'f1', shape: [] },
  floors: [
    { id: 'f0', buildingId: 'b', name: '0', order: 0, shape: [] },
    { id: 'f1', buildingId: 'b', name: '1', order: 1, shape: [] },
  ],
  rooms: [
    room('D01-101', 'f1', { name: 'Kitchen', kind: 'food', toiletType: null, ...placed('food') }),
    room('D01-102', 'f1', { name: 'Study commons', kind: 'study', toiletType: null, ...placed('study') }),
    room('D01-103', 'f1', { name: 'Postgrad study', kind: 'study', toiletType: null, ...placed('study'), details: 'Restricted: postgraduate only' }),
    room('D01-001', 'f0', { name: 'WC', kind: 'toilet', toiletType: null, ...placed('toilet') }),
  ],
}

const facility = (id: string, extra: Partial<Facility>): Facility => ({
  id, type: 'water', floorId: 'f1', roomId: null, point: [174.7, -36.8], name: id, details: null,
  quantity: 1, version: 1, state: { faultyCount: null, condition: 'unknown', presence: 'unknown', updatedAt: null }, ...extra,
})

const facilities: Facility[] = [
  facility('mw-1', { type: 'microwave', roomId: 'f1/D01-101', quantity: 1, version: 1, state: { faultyCount: null, condition: 'working', presence: 'present', updatedAt: '2026-12-03T00:00:00Z' } }),
  facility('water-1', { type: 'water', roomId: 'f1/D01-101' }),
  facility('water-2', { type: 'water', name: 'Corridor bottle refill' }),
  facility('mw-2', { type: 'microwave', roomId: 'f1/D01-102', quantity: 1, version: 1, state: { faultyCount: null, condition: 'working', presence: 'absent', updatedAt: '2026-12-03T00:00:00Z' } }),
  // On a floor the building data does not have, such as a hidden accommodation floor.
  facility('water-hidden', { type: 'water', floorId: 'f9' }),
]

const none: FilterChoice = { roomCategories: [], facilityTypes: [], onlyWorking: false }

describe('filterPlaces', () => {
  it('returns nothing when nothing is chosen', () => {
    expect(filterPlaces(building, facilities, none)).toEqual([])
  })

  it('lists places with any chosen facility type, says which each has, and puts places with all of them first', () => {
    const results = filterPlaces(building, facilities, { ...none, facilityTypes: ['microwave', 'water'] })
    expect(results.map((r) => r.name)).toEqual(['Kitchen', 'Corridor bottle refill', 'Study commons'])
    const [kitchen, corridor, study] = results
    expect(kitchen.hasAll).toBe(true)
    expect(kitchen.roomCategory).toBeNull()
    expect(kitchen.facilities).toEqual([
      { type: 'microwave', facilityIds: ['mw-1'], state: 'working' },
      { type: 'water', facilityIds: ['water-1'], state: 'unknown' },
    ])
    expect(corridor).toMatchObject({ roomId: null, facilityId: 'water-2', hasAll: false })
    // Absent shows as Not there, whatever the last condition was.
    expect(study.facilities).toEqual([{ type: 'microwave', facilityIds: ['mw-2'], state: 'absent' }])
  })

  it('lists study rooms and toilets by their kind in the map data, but never restricted rooms', () => {
    const results = filterPlaces(building, [], { ...none, roomCategories: ['study', 'toilets'] })
    expect(results.map((r) => [r.name, r.roomCategory, r.facilities])).toEqual([
      ['WC', 'toilets', []],
      ['Study commons', 'study', []],
    ])
    expect(results.some((r) => r.name === 'Postgrad study')).toBe(false)
  })

  it('puts a room first when it is in a chosen room category and has a chosen facility type', () => {
    const results = filterPlaces(building, facilities, { ...none, roomCategories: ['study'], facilityTypes: ['microwave'] })
    expect(results.map((r) => [r.name, r.hasAll])).toEqual([['Study commons', true], ['Kitchen', false]])
    expect(results[0]).toMatchObject({ roomCategory: 'study', facilities: [{ type: 'microwave', facilityIds: ['mw-2'] }] })
  })

  it('never shows anything on a floor the building data leaves out', () => {
    const results = filterPlaces(building, facilities, { ...none, facilityTypes: ['water'] })
    expect(matchedFacilityIds(results)).not.toContain('water-hidden')
  })

  it('never shows a facility in a restricted room', () => {
    const inPostgradStudy = facility('mw-restricted', { type: 'microwave', roomId: 'f1/D01-103' })
    const results = filterPlaces(building, [...facilities, inPostgradStudy], { ...none, facilityTypes: ['microwave'] })
    expect(matchedFacilityIds(results)).not.toContain('mw-restricted')
  })

  it('still finds facilities while the building data, and so its floors, is not loaded yet', () => {
    const results = filterPlaces({ floors: [], rooms: [] }, facilities, { ...none, facilityTypes: ['microwave', 'water'] })
    expect(matchedFacilityIds(results).sort()).toEqual(['mw-1', 'mw-2', 'water-1', 'water-2', 'water-hidden'])
  })

  it('keeps only facilities marked Working when asked, and still lists rooms, which have no reported state', () => {
    const results = filterPlaces(building, facilities, { roomCategories: ['toilets'], facilityTypes: ['microwave', 'water'], onlyWorking: true })
    expect(results.map((r) => r.name)).toEqual(['WC', 'Kitchen'])
    expect(results[1].facilities).toEqual([{ type: 'microwave', facilityIds: ['mw-1'], state: 'working' }])
  })

  it('counts results per floor and collects the facilities and rooms to highlight', () => {
    const results = filterPlaces(building, facilities, { ...none, roomCategories: ['toilets'], facilityTypes: ['water'] })
    expect(countByFloor(results)).toEqual({ f0: 1, f1: 2 })
    expect(matchedFacilityIds(results).sort()).toEqual(['water-1', 'water-2'])
    expect(matchedRoomIds(results).sort()).toEqual(['f0/D01-001', 'f1/D01-101'])
  })
})

describe('listedFacilities', () => {
  it('leaves out facilities on hidden floors and in restricted rooms, and keeps the rest', () => {
    const inPostgradStudy = facility('mw-restricted', { type: 'microwave', roomId: 'f1/D01-103' })
    const listed = listedFacilities(building, [...facilities, inPostgradStudy])
    expect(listed.map((f) => f.id)).toEqual(['mw-1', 'water-1', 'water-2', 'mw-2'])
  })
})

describe('toggled', () => {
  it('adds a choice in the order the filter shows, and removes a chosen one', () => {
    const order = ['microwave', 'printer', 'vending', 'water', 'other'] as const
    expect(toggled(order, ['water'], 'printer')).toEqual(['printer', 'water'])
    expect(toggled(order, ['printer', 'water'], 'printer')).toEqual(['water'])
  })

  it('counts what is chosen across rooms and facilities', () => {
    expect(chosenCount(none)).toBe(0)
    expect(chosenCount({ ...none, roomCategories: ['toilets'], facilityTypes: ['water', 'other'] })).toBe(3)
  })
})

describe('room helpers', () => {
  it('spots restricted rooms from their name or details', () => {
    expect(isRestricted(room('X', 'f1', { name: 'Staff only lounge' }))).toBe(true)
    expect(isRestricted(room('X', 'f1', { details: 'Authorised users' }))).toBe(true)
    expect(isRestricted(room('X', 'f1', { name: 'Study Space-Postgraduate' }))).toBe(true)
    expect(isRestricted(room('X', 'f1', { name: 'Study commons' }))).toBe(false)
  })

  it('names a room by its kind when the source has no real name', () => {
    expect(placeName(room('X', 'f1', { name: 'Unclassified Facilities', kind: 'other', toiletType: null, ...placed('other') }))).toBe('Room')
    expect(placeName(room('X', 'f1', { name: 'Te Kāuta Student Kitchen', kind: 'food', toiletType: null, ...placed('food') }))).toBe('Te Kāuta Student Kitchen')
  })
})


it('filters every map room category and passes its IDs to map highlighting', () => {
  const rooms = [
    room('study', 'f1', { kind: 'study', name: 'Study commons', place: { subtype: 'study', groups: ['learning'] } }),
    ...PLACE_GROUPS.filter((g) => g !== 'learning').map((group) => room(group, 'f1', { kind: 'other', name: group, place: { subtype: 'retail', groups: [group] } })),
  ]
  const data = { ...building, rooms }
  for (const category of MAP_ROOM_CATEGORIES) {
    const results = filterPlaces(data, [], { ...none, roomCategories: [category], onlyWorking: true })
    expect(matchedRoomIds(results)).toEqual([`f1/${category === 'learning' ? 'study' : category}`])
    expect(countByFloor(results)).toEqual({ f1: 1 })
  }
})

it('never lists rooms without an agreed category, such as offices, lifts and stairs', () => {
  const rooms = (['office', 'lift', 'stairs', 'other'] as const).map((kind) => room(kind, 'f1', { kind, ...placed(kind) }))
  for (const category of MAP_ROOM_CATEGORIES) expect(filterPlaces({ ...building, rooms }, [], { ...none, roomCategories: [category] })).toEqual([])
})

it('does not classify prayer or disability resource rooms as open study spaces', () => {
  const rooms = ['Prayer room', 'Disability resource room'].map((name) => room(name, 'f1', { kind: 'study', toiletType: null, ...placed('study'), name }))
  expect(filterPlaces({ ...building, rooms }, [], { ...none, roomCategories: ['study'] })).toEqual([])
})

it('includes confirmed partly available groups in working results without treating them as fully working', () => {
  const partial: Facility = { id: 'partial', type: 'microwave', floorId: building.floors[0].id, roomId: null, point: [0, 0], name: 'Microwave', details: null, quantity: 8, version: 1,
    state: { condition: 'partial', presence: 'present', workingCount: 6, faultyCount: 2, updatedAt: null } }
  const results = filterPlaces(building, [partial], { ...NO_FILTER, facilityTypes: ['microwave'], onlyWorking: true })
  expect(results).toHaveLength(1)
  expect(results[0].facilities[0].state).toBe('partial')
})
