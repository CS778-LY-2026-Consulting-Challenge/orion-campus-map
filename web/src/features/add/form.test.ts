import { describe, expect, it } from 'vitest'
import { validateFacility } from './form'
import type { BuildingData, NewFacility } from '../../shared/types'

const building: BuildingData = {
  building: { id: 'demo', code: 'D', name: 'Demo', entranceFloorId: 'demo-0', shape: [] },
  floors: [{ id: 'demo-0', buildingId: 'demo', name: '0', order: 0, shape: [] }],
  rooms: [{ id: 'demo-0/study', floorId: 'demo-0', code: 'S', name: 'Study room', kind: 'study', toiletType: null, point: [0, 0], shape: null, details: null }],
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
