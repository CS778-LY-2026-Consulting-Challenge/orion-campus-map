import { expect, it } from 'vitest'
import type { CampusBuilding } from '../../map/adapter'
import type { Facility, Room } from '../../shared/types'
import { resolveSaved, type BuildingContents } from './resolveSaved'
import type { SavedPlace } from './savedPlaces'

// Made-up data.
const buildings = [{ id: 'b-315', code: '315', name: 'Demo Hall', shape: [], point: [0, 0] }] as unknown as CampusBuilding[]
const room = { id: '315-4/315-420', floorId: '315-4', name: 'Quiet room' } as Room
const facility = { id: 'f-1', name: 'Colour printer' } as Facility
const saved: SavedPlace[] = [
  { kind: 'facility', id: 'f-1', buildingCode: '315', name: 'Printer' },
  { kind: 'room', id: room.id, buildingCode: '315', name: 'Study room' },
  { kind: 'building', id: '315', buildingCode: '315', name: 'Old name' },
]
const ready = new Map<string, BuildingContents>([['315', { status: 'ready', rooms: [room], facilities: [facility] }]])

it('lists saved places newest first with their current names', () => {
  expect(resolveSaved(saved, buildings, ready).map(({ name, where }) => [name, where])).toEqual([
    ['Colour printer', 'Facility · Demo Hall'],
    ['Quiet room', 'Room · Demo Hall'],
    ['Demo Hall', 'Building'],
  ])
})

it('leaves out a saved place that no longer exists', () => {
  const gone = new Map<string, BuildingContents>([['315', { status: 'ready', rooms: [], facilities: [] }]])
  expect(resolveSaved(saved, buildings, gone).map((place) => place.kind)).toEqual(['building'])
  expect(resolveSaved([{ kind: 'building', id: '999', buildingCode: '999', name: 'Gone' }], buildings, ready)).toEqual([])
})

it('keeps places it could not check yet, with their saved names, so a bad connection never empties the list', () => {
  const failed = new Map<string, BuildingContents>([['315', { status: 'failed' }]])
  expect(resolveSaved(saved, buildings, failed).map(({ name, checked }) => [name, checked])).toEqual([
    ['Printer', false], ['Study room', false], ['Demo Hall', true],
  ])
  expect(resolveSaved(saved, null, new Map())).toHaveLength(3)
})
