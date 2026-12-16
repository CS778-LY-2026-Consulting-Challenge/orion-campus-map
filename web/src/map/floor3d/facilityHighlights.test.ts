import { expect, it } from 'vitest'
import type { BuildingData, Facility, Shape } from '../../shared/types'
import { makeFrame } from './frame'
import { buildScene } from './scene'
import { facilityHighlights } from './facilityHighlights'
import { placed } from '../../test/placed'

const point = (x: number, y: number): [number, number] => [x / 100_000, y / 100_000]
const rectangle = (x: number, y: number, size: number): Shape => [[[point(x, y), point(x + size, y), point(x + size, y + size), point(x, y + size), point(x, y)]]]
const data: BuildingData = {
  building: { id: 'test', code: 'test', name: 'Test building', shape: rectangle(0, 0, 20), entranceFloorId: 'lower' },
  floors: ['lower', 'upper'].map((id, order) => ({ id, buildingId: 'test', name: String(order), order, shape: rectangle(0, 0, 20) })),
  rooms: ['lower', 'upper'].map((floorId) => ({ id: `${floorId}-room`, floorId, name: 'Room', code: null, kind: 'other', toiletType: null, ...placed('other'), shape: rectangle(1, 1, 4), point: point(3, 3), details: null })),
}
const frame = makeFrame(data.building.shape)
const scene = buildScene(data, frame)
const facility: Facility = { id: 'machine', floorId: 'upper', roomId: null, type: 'water', name: 'Drinking water', point: point(3, 3), details: null, quantity: 1, version: 1, state: { faultyCount: null, condition: 'working', presence: 'present', updatedAt: null } }
const resolve = (item = facility, ids = ['machine']) => facilityHighlights(scene, frame, ['lower', 'upper'], [item], ids)

it('highlights the containing room on the correct floor when the saved room link is missing', () => {
  const result = resolve()
  expect([...result.roomIds]).toEqual(['upper-room'])
  expect(result.patches.features).toHaveLength(0)
})
it('keeps an explicit room association', () => {
  expect([...resolve({ ...facility, roomId: 'upper-room', point: point(10, 10) }).roomIds]).toEqual(['upper-room'])
})
it('gives a facility on open floor a local footprint instead of highlighting an unrelated room', () => {
  const result = resolve({ ...facility, point: point(10, 10) })
  expect(result.roomIds.size).toBe(0)
  expect(result.patches.features).toHaveLength(1)
  expect(result.patches.features[0].properties.f).toBe(1)
})
it('clears highlighting when deselected and never draws outside the floor', () => {
  expect(resolve(facility, []).roomIds.size).toBe(0)
  expect(resolve(facility, []).patches.features).toHaveLength(0)
  expect(resolve({ ...facility, point: point(30, 30) }).patches.features).toHaveLength(0)
})

it('shows a local footprint for a room mapped only as a point', () => {
  const pointScene = buildScene({ ...data, rooms: data.rooms.map((room) => ({ ...room, shape: null })) }, frame)
  const result = facilityHighlights(pointScene, frame, ['lower', 'upper'], [{ ...facility, roomId: 'upper-room' }], ['machine'])
  expect([...result.roomIds]).toEqual(['upper-room'])
  expect(result.patches.features).toHaveLength(1)
})
