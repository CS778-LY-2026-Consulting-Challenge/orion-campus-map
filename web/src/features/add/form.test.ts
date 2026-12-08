import { describe, expect, it } from 'vitest'
import { validateFacility } from './form'
import type { BuildingData, NewFacility } from '../../shared/types'

const building: BuildingData = {
  building: { id: 'demo', code: 'D', name: 'Demo', entranceFloorId: 'demo-0', shape: [] },
  floors: [{ id: 'demo-0', buildingId: 'demo', name: '0', order: 0, shape: [] }],
  rooms: [{ id: 'demo-0/study', floorId: 'demo-0', code: 'S', name: 'Study room', kind: 'study', point: [0, 0], shape: null, details: null }],
}
const input: NewFacility = { type: 'water', name: ' Water ', details: null, floorId: 'demo-0', roomId: null, point: [0, 0] }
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
  it('only allows study facilities in designated unrestricted study rooms', () => {
    expect(() => validateFacility(building, { ...input, type: 'study' })).toThrow()
    expect(validateFacility(building, { ...input, type: 'study', roomId: 'demo-0/study' }).type).toBe('study')
    for (const name of ['Prayer room', 'Community space', 'Disability resource room', 'Staff only study']) {
      expect(() => validateFacility({ ...building, rooms: [{ ...building.rooms[0], name }] }, { ...input, type: 'study', roomId: 'demo-0/study' })).toThrow()
    }
  })
})

it('saves a custom facility as Other with a trimmed name', () => {
  expect(validateFacility(building, { ...input, type: 'other', name: '  Printer  ' })).toMatchObject({ type: 'other', name: 'Printer', details: null })
})

it('keeps arbitrary type names out of the shared categories', () => {
  expect(() => validateFacility(building, { ...input, type: 'printer' })).toThrow()
})
