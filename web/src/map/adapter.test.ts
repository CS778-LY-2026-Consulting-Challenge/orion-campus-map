import { afterEach, expect, it, vi } from 'vitest'
import { MapDataError, findBuilding, loadBuilding, toBuildingData } from './adapter'

// Made-up data in the MapsIndoors format. No University data is stored here.
const square = (x: number, y: number) => [[[x, y], [x + 0.0001, y], [x + 0.0001, y + 0.0001], [x, y + 0.0001], [x, y]]]
const at = (x: number, y: number) => ({ type: 'Point', coordinates: [x, y] })

const building = {
  id: 'b-1',
  administrativeId: '900',
  venueId: 'venue-1',
  defaultFloor: 0,
  buildingInfo: { name: 'B900 Test Hall' },
  geometry: { type: 'Polygon', coordinates: square(174.76, -36.85) },
  floors: {
    '0': { id: 'f-ground', name: '1', geometry: { type: 'MultiPolygon', coordinates: [square(174.76, -36.85)] } },
    '-10': { id: 'f-lower', name: '0', geometry: { type: 'MultiPolygon', coordinates: [square(174.76, -36.85)] } },
  },
}
const otherBuilding = { ...building, id: 'b-2', administrativeId: '901' }

const location = (id: string, props: Record<string, unknown>, geometry: unknown = { type: 'Polygon', coordinates: square(174.76, -36.85) }) => ({
  id,
  type: 'Feature',
  geometry,
  properties: {
    name: 'Seminar Room', building: '900', floor: '0', type: 'Teaching spaces', locationType: 'room',
    externalId: '900-101', description: null, anchor: at(174.76005, -36.84995), ...props,
  },
})

const locations = [
  location('r-1', { description: '  Opens 8am to 9pm  ' }),
  location('r-2', { name: 'Stairs', type: 'Stairs', floor: '-10', externalId: null }),
  location('r-3', { name: 'Student Hub', type: 'Student hubs', externalId: '900-102' }),
  location('p-1', { name: 'Drinking fountain', type: 'Drinking fountain', locationType: 'poi', externalId: null }, at(174.76001, -36.84999)),
  location('x-1', { building: '901' }),
]

afterEach(() => vi.unstubAllGlobals())

it('converts one building and its rooms to the shared types, with IDs built from codes', () => {
  const data = toBuildingData(findBuilding([otherBuilding, building], '900'), locations, '900')

  expect(data.building).toEqual({
    id: '900', code: '900', name: 'Test Hall', shape: [square(174.76, -36.85)], entranceFloorId: '900-1',
  })
  expect(data.floors.map((f) => [f.id, f.name, f.order])).toEqual([['900-0', '0', 0], ['900-1', '1', 1]])
  expect(data.rooms).toEqual([
    {
      id: '900-1/900-101', floorId: '900-1', code: '900-101', name: 'Seminar Room', kind: 'teaching',
      shape: [square(174.76, -36.85)], point: [174.76005, -36.84995], details: 'Opens 8am to 9pm',
    },
    expect.objectContaining({ id: '900-0/source-r-2', floorId: '900-0', code: null, kind: 'stairs', details: null }),
    // Student hubs mix study with other uses, so they are not designated study spaces.
    expect.objectContaining({ id: '900-1/900-102', kind: 'service' }),
  ])
})

it('merges a room the source splits into several shapes with the same code', () => {
  const split = [
    location('a', { name: 'Lobby', externalId: '900-033' }, { type: 'Polygon', coordinates: square(174.76, -36.85) }),
    location('b', { name: 'Lobby', externalId: '900-033', description: 'Open all day' }, { type: 'Polygon', coordinates: square(174.761, -36.85) }),
    location('c', { name: 'Stairs', externalId: '900-S1', floor: '-10' }),
    location('d', { name: 'Stairs', externalId: '900-S1', floor: '0' }),
  ]

  const rooms = toBuildingData(findBuilding([building], '900'), split, '900').rooms

  expect(rooms.map((r) => r.id)).toEqual(['900-1/900-033', '900-0/900-S1', '900-1/900-S1'])
  expect(rooms[0].shape).toEqual([square(174.76, -36.85), square(174.761, -36.85)])
  expect(rooms[0].details).toBe('Open all day')
})

it('keeps a room that has only a point, so the map can show it as a marker', () => {
  const rooms = toBuildingData(findBuilding([building], '900'), [location('r-9', { externalId: '900-109' }, at(174.76, -36.85))], '900').rooms

  expect(rooms).toEqual([expect.objectContaining({ id: '900-1/900-109', shape: null, point: [174.76005, -36.84995] })])
})

it('rejects invalid map data with an error that says what is wrong', () => {
  const broken = [location('r-1', { anchor: 'not a point' })]

  expect(() => toBuildingData(findBuilding([building], '900'), broken, '900')).toThrow(MapDataError)
  expect(() => toBuildingData(findBuilding([building], '900'), broken, '900')).toThrow(/locations of building 900.*\n.*anchor/s)
  expect(() => findBuilding([{ ...building, floors: 'none' }], '900')).toThrow(/building 900.*\n.*floors/s)
})

it('hides every floor that has student accommodation, with all its rooms', () => {
  const mixed = [
    location('r-1', {}),
    location('acc', { name: 'Stud Residential Accom', type: 'Stud Residential Accom', floor: '-10', externalId: '900-001' }),
    location('lounge', { name: 'Lounge', type: 'Study spaces', floor: '-10', externalId: '900-002' }),
  ]

  const data = toBuildingData(findBuilding([building], '900'), mixed, '900')

  expect(data.floors.map((f) => f.id)).toEqual(['900-1'])
  expect(data.rooms.map((r) => r.id)).toEqual(['900-1/900-101'])
})

it('opens on the nearest floor that can be shown when the entrance floor is hidden', () => {
  const lowEntrance = { ...building, defaultFloor: -10 }
  const accommodation = [location('acc', { type: 'Stud Residential Accom', floor: '-10' })]

  expect(toBuildingData(findBuilding([lowEntrance], '900'), accommodation, '900').building.entranceFloorId).toBe('900-1')
})

it('still rejects an entrance floor that the building does not have', () => {
  const noEntrance = { ...building, defaultFloor: 20 }

  expect(() => toBuildingData(findBuilding([noEntrance], '900'), locations, '900')).toThrow('Building 900 has no entrance floor 20')
})

it('still rejects an accommodation room on a floor the building does not have', () => {
  const stray = [location('acc', { type: 'Stud Residential Accom', floor: '30' })]

  expect(() => toBuildingData(findBuilding([building], '900'), stray, '900')).toThrow('Room acc in building 900 is on unknown floor 30')
})

it('never shows a childcare centre', () => {
  const named = (name: string) => [{ ...building, buildingInfo: { name } }]

  expect(() => findBuilding(named('B900 Symonds Street Early Childhood Centre'), '900')).toThrow('Building 900 is a childcare centre')
  expect(() => findBuilding(named('B900 Te Kōhanga Reo'), '900')).toThrow('childcare centre')
  expect(() => findBuilding(named('B900 Nicholls Lane ECE'), '900')).toThrow('childcare centre')
  // A hall of residence whose name contains "kohanga" is not a childcare centre.
  expect(findBuilding(named('B900 Waikohanga House'), '900').id).toBe('b-1')
})

it('rejects a building that is not in the map data', () => {
  expect(() => findBuilding([otherBuilding], '900')).toThrow('Building 900 is not in the map data')
})

it('loads a building from the map source, one campus at a time', async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json([building]))
    .mockResolvedValueOnce(Response.json(locations))
  vi.stubGlobal('fetch', fetch)

  const data = await loadBuilding('900')

  expect(data.rooms).toHaveLength(3)
  expect(fetch.mock.calls[0][0]).toMatch(/\/sync\/buildings\?solutionId=auckland/)
  expect(fetch.mock.calls[1][0]).toMatch(/\/sync\/locations\?solutionId=auckland.*&venueId=venue-1$/)
})

it('reports a failed request', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })))

  await expect(loadBuilding('900')).rejects.toThrow('Map data request failed: 503')
})
