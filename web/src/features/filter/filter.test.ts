import { describe, expect, it } from 'vitest'
import type { BuildingData, Facility, Room } from '../../shared/types'
import { isRestricted } from '../../shared/placeEligibility'
import { countByFloor, filterPlaces, matchedFacilityIds, matchedRoomIds, placeName } from './filter'

const room = (id: string, floorId: string, extra: Partial<Room> = {}): Room => ({
  id: `${floorId}/${id}`, floorId, code: id, name: 'Room', kind: 'teaching', shape: null, point: [174.7, -36.8], details: null, ...extra,
})

const building: BuildingData = {
  building: { id: 'b', code: 'D01', name: 'Demo Hall', entranceFloorId: 'f1', shape: [] },
  floors: [
    { id: 'f0', buildingId: 'b', name: '0', order: 0, shape: [] },
    { id: 'f1', buildingId: 'b', name: '1', order: 1, shape: [] },
  ],
  rooms: [
    room('D01-101', 'f1', { name: 'Kitchen', kind: 'food' }),
    room('D01-102', 'f1', { name: 'Study commons', kind: 'study' }),
    room('D01-103', 'f1', { name: 'Postgrad study', kind: 'study', details: 'Restricted: postgraduate only' }),
    room('D01-001', 'f0', { name: 'WC', kind: 'toilet' }),
  ],
}

const facility = (id: string, extra: Partial<Facility>): Facility => ({
  id, type: 'water', floorId: 'f1', roomId: null, point: [174.7, -36.8], name: id, details: null,
  state: { condition: 'unknown', presence: 'unknown', updatedAt: null }, ...extra,
})

const facilities: Facility[] = [
  facility('mw-1', { type: 'microwave', roomId: 'f1/D01-101', state: { condition: 'working', presence: 'present', updatedAt: '2026-12-03T00:00:00Z' } }),
  facility('water-1', { type: 'water', roomId: 'f1/D01-101' }),
  facility('water-2', { type: 'water', name: 'Corridor bottle refill' }),
  facility('mw-2', { type: 'microwave', roomId: 'f1/D01-102', state: { condition: 'working', presence: 'absent', updatedAt: '2026-12-03T00:00:00Z' } }),
  // On a floor the building data does not have, such as a hidden accommodation floor.
  facility('water-hidden', { type: 'water', floorId: 'f9' }),
]

describe('filterPlaces', () => {
  it('returns nothing when no type is chosen', () => {
    expect(filterPlaces(building, facilities, { types: [], onlyWorking: false })).toEqual([])
  })

  it('lists places with any chosen type, says which each has, and puts places with all of them first', () => {
    const results = filterPlaces(building, facilities, { types: ['microwave', 'water'], onlyWorking: false })
    expect(results.map((r) => r.name)).toEqual(['Kitchen', 'Corridor bottle refill', 'Study commons'])
    const [kitchen, corridor, study] = results
    expect(kitchen.hasAll).toBe(true)
    expect(kitchen.matches).toEqual([
      { type: 'microwave', facilityIds: ['mw-1'], state: 'working', demo: false },
      { type: 'water', facilityIds: ['water-1'], state: 'unknown', demo: false },
    ])
    expect(corridor).toMatchObject({ roomId: null, facilityId: 'water-2', hasAll: false })
    // Absent shows as Not there, whatever the last condition was.
    expect(study.matches).toEqual([{ type: 'microwave', facilityIds: ['mw-2'], state: 'absent', demo: false }])
  })

  it('counts study rooms and toilets by their kind, but never restricted rooms', () => {
    const results = filterPlaces(building, [], { types: ['study', 'toilet'], onlyWorking: false })
    expect(results.map((r) => [r.name, r.matches[0].type, r.matches[0].state])).toEqual([
      ['WC', 'toilet', null],
      ['Study commons', 'study', null],
    ])
    expect(results.some((r) => r.name === 'Postgrad study')).toBe(false)
  })

  it('never shows anything on a floor the building data leaves out', () => {
    const results = filterPlaces(building, facilities, { types: ['water'], onlyWorking: false })
    expect(matchedFacilityIds(results)).not.toContain('water-hidden')
  })

  it('keeps only facilities marked Working when asked, leaving out Unknown, Absent and rooms with no report', () => {
    const results = filterPlaces(building, facilities, { types: ['microwave', 'water', 'study'], onlyWorking: true })
    expect(results.map((r) => r.name)).toEqual(['Kitchen'])
    expect(results[0].matches).toEqual([{ type: 'microwave', facilityIds: ['mw-1'], state: 'working', demo: false }])
  })

  it('counts results per floor and collects the facilities and rooms to highlight', () => {
    const results = filterPlaces(building, facilities, { types: ['water', 'toilet'], onlyWorking: false })
    expect(countByFloor(results)).toEqual({ f0: 1, f1: 2 })
    expect(matchedFacilityIds(results).sort()).toEqual(['water-1', 'water-2'])
    expect(matchedRoomIds(results).sort()).toEqual(['f0/D01-001', 'f1/D01-101'])
  })

  it('includes demo facilities, so the MVP demo can show filter results until real data replaces them', () => {
    const demo = facility('demo-water-f1/D01-102', { type: 'water', roomId: 'f1/D01-102' })
    const results = filterPlaces(building, [demo], { types: ['water'], onlyWorking: false })
    expect(matchedFacilityIds(results)).toEqual(['demo-water-f1/D01-102'])
    expect(results[0].matches[0].demo).toBe(true)
  })

  it('does not mark a match from a real facility, or a room counted by its kind, as a demo', () => {
    const results = filterPlaces(building, facilities, { types: ['microwave', 'toilet'], onlyWorking: false })
    expect(results.flatMap((r) => r.matches.map((m) => m.demo))).not.toContain(true)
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
    expect(placeName(room('X', 'f1', { name: 'Unclassified Facilities', kind: 'other' }))).toBe('Room')
    expect(placeName(room('X', 'f1', { name: 'Te Kāuta Student Kitchen', kind: 'food' }))).toBe('Te Kāuta Student Kitchen')
  })
})
