import { expect, it } from 'vitest'
import type { BuildingData, Room, RoomKind } from '../../shared/types'
import { demoFacilitiesFor, isDemo } from './demoFacilities'

const room = (floorId: string, code: string, kind: RoomKind): Room =>
  ({ id: `${floorId}/${code}`, floorId, code, name: code, kind, shape: null, point: [174.7, -36.8], details: null })

const building: BuildingData = {
  building: { id: '900', code: '900', name: 'Test Hall', shape: [], entranceFloorId: '900-1' },
  floors: [
    { id: '900-1', buildingId: '900', name: '1', order: 0, shape: [] },
    { id: '900-2', buildingId: '900', name: '2', order: 1, shape: [] },
  ],
  rooms: [
    room('900-1', '900-101', 'toilet'), room('900-1', '900-102', 'toilet'), room('900-1', '900-103', 'lift'),
    room('900-1', '900-104', 'food'), room('900-1', '900-105', 'office'),
    room('900-2', '900-201', 'toilet'), room('900-2', '900-202', 'study'),
  ],
}

it('puts each demo facility in a room of a fitting kind, at most one of each type per floor', () => {
  const facilities = demoFacilitiesFor(building)
  expect(facilities.map((f) => `${f.type}@${f.roomId}`)).toEqual([
    'toilet@900-1/900-101', 'water@900-1/900-103', 'microwave@900-1/900-104',
    'toilet@900-2/900-201', 'study@900-2/900-202',
  ])
  expect(new Set(facilities.map((f) => f.id)).size).toBe(facilities.length)
})

it('shows every marker state among the demo facilities, and marks them as unverified samples', () => {
  const facilities = demoFacilitiesFor(building)
  const states = new Set(facilities.map(({ state }) => state.presence === 'absent' ? 'absent' : state.condition))
  expect([...states].sort()).toEqual(['absent', 'not-working', 'unknown', 'working'])
  for (const f of facilities) {
    expect(f.name).toMatch(/\(demo\)$/)
    expect(isDemo(f)).toBe(true)
    if (f.state.condition === 'unknown') expect(f.state.updatedAt).toBeNull()
  }
})
