import { expect, it } from 'vitest'
import type { BuildingData, Room } from '../../shared/types'
import { describeLocation } from './location'

const room = (id: string, extra: Partial<Room> = {}): Room =>
  ({ id, floorId: 'f2', code: '900-231', name: 'Study commons', kind: 'study', toiletType: null, shape: null, point: [174.7, -36.8], details: null, ...extra })

const building: BuildingData = {
  building: { id: 'b', code: '900', name: 'Test Hall', entranceFloorId: 'f2', shape: [] },
  floors: [{ id: 'f2', buildingId: 'b', name: '2', order: 2, shape: [] }],
  rooms: [room('f2/900-231'), room('f2/900-232', { code: '900-232', name: 'Unclassified', kind: 'office', toiletType: null })],
}

it('says the floor and the room with its code, or open floor when no room is under the pin', () => {
  expect(describeLocation(building, { floorId: 'f2', roomId: 'f2/900-231', point: [0, 0] })).toBe('Floor 2 · Study commons (900-231)')
  expect(describeLocation(building, { floorId: 'f2', roomId: 'f2/900-232', point: [0, 0] })).toBe('Floor 2 · Office (900-232)')
  expect(describeLocation(building, { floorId: 'f2', roomId: null, point: [0, 0] })).toBe('Floor 2 · Open floor area')
})
