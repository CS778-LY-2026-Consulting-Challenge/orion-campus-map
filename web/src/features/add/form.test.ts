import { describe, expect, it } from 'vitest'
import { facilityProblem, otherFacilityNames, validateFacility } from './form'
import { newFacilitySchema, type BuildingData, type Facility, type NewFacility } from '../../shared/types'
import { placed } from '../../test/placed'

const building: BuildingData = {
  building: { id: 'demo', code: 'D', name: 'Demo', entranceFloorId: 'demo-0', shape: [] },
  floors: [{ id: 'demo-0', buildingId: 'demo', name: '0', order: 0, shape: [] }],
  rooms: [{ id: 'demo-0/study', floorId: 'demo-0', code: 'S', name: 'Study room', kind: 'study', toiletType: null, ...placed('study'), point: [0, 0], shape: null, details: null }],
}
const input: NewFacility = { type: 'water', name: ' Water ', details: null, floorId: 'demo-0', roomId: null, point: [0, 0], quantity: 1, initialState: { condition: 'unknown', faultyCount: null } }
describe('adding a facility', () => {
  it('accepts a facility on a shown floor and trims its name', () => {
    expect(validateFacility(building, input).name).toBe('Water')
  })
  it('rejects empty names and excessive details', () => {
    expect(() => validateFacility(building, { ...input, name: ' ' })).toThrow()
    expect(() => validateFacility(building, { ...input, details: 'a'.repeat(201) })).toThrow()
  })
  it('rejects hidden floors and unknown rooms', () => {
    expect(() => validateFacility(building, { ...input, floorId: 'hidden' })).toThrow()
    expect(() => validateFacility(building, { ...input, roomId: 'missing' })).toThrow()
  })
  it('accepts every Added facility type, in a room or not', () => {
    for (const type of ['microwave', 'printer', 'vending', 'water', 'other'] as const) {
      expect(validateFacility(building, { ...input, type, roomId: 'demo-0/study' }).type).toBe(type)
    }
  })
})

it('saves a custom facility as Other with a trimmed name', () => {
  expect(validateFacility(building, { ...input, type: 'other', name: '  Binding machine  ' })).toMatchObject({ type: 'other', name: 'Binding machine', details: null })
})

it('refuses toilets and study spaces, which are rooms in the map data, and arbitrary type names', () => {
  for (const type of ['toilet', 'study', 'binding']) expect(() => validateFacility(building, { ...input, type })).toThrow()
})

it.each([0, 8, -1])('explains invalid working count %s as a partial availability error', (workingCount) => {
  const initialState = { condition: 'partial' as const, workingCount, faultyCount: 0 }
  const parsed = newFacilitySchema.safeParse({ ...input, quantity: 8, initialState })
  expect(parsed.success).toBe(false)
  if (!parsed.success) {
    expect(facilityProblem(parsed.error, initialState)).toBe('Enter how many work: a whole number from 1 to one less than the total.')
  }
})

describe('names to suggest for an Other facility', () => {
  const record = (id: string, type: Facility['type'], name: string): Facility => ({
    id, type, name, floorId: 'demo-0', roomId: null, point: [0, 0], details: null, quantity: 1, version: 1,
    state: { condition: 'unknown', presence: 'present', faultyCount: null, updatedAt: null },
  })

  it('lists each Other name once, in order, and leaves the fixed types out', () => {
    expect(otherFacilityNames([
      record('a', 'other', 'Charging point'), record('b', 'other', 'Binding machine'),
      record('c', 'other', 'charging point'), record('d', 'microwave', 'Microwave'),
    ])).toEqual(['Binding machine', 'Charging point'])
  })
})
