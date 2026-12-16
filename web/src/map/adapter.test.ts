import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MapDataError, findBuilding, toBuildingData, toCampusMap } from './adapter'

// Loading shares results while the page is open and saves copies on the
// device, so each test starts as a fresh page with an empty device store.
beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('indexedDB', new IDBFactory())
})
// A fresh copy of the adapter, as after a page reload.
const fresh = () => import('./adapter')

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
    externalId: '900-101', description: null, anchor: at(174.76005, -36.84995), categories: {}, status: 3, ...props,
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
      id: '900-1/900-101', floorId: '900-1', code: '900-101', name: 'Seminar Room', kind: 'teaching', toiletType: null,
      place: { subtype: 'teaching', groups: ['learning'] },
      source: { name: 'Seminar Room', type: 'Teaching spaces', categories: [] },
      shape: [square(174.76, -36.85)], point: [174.76005, -36.84995], details: 'Opens 8am to 9pm',
    },
    expect.objectContaining({ id: '900-0/source-r-2', floorId: '900-0', code: null, kind: 'stairs', toiletType: null, details: null }),
    // Student hubs mix study with other uses, so they are not designated study spaces.
    expect.objectContaining({ id: '900-1/900-102', kind: 'service', toiletType: null }),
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

it('leaves out a floor the source puts away from its building, with its rooms', () => {
  const stray = { ...building, floors: { ...building.floors, '-10': { ...building.floors['-10'], geometry: { type: 'MultiPolygon', coordinates: [square(174.76, -36.86)] } } } }
  const rooms = [location('r-1', {}), location('r-2', { floor: '-10', externalId: '900-001' })]

  const data = toBuildingData(findBuilding([stray], '900'), rooms, '900')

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

  const { loadBuilding } = await fresh()
  const data = await loadBuilding('900')

  expect(data.rooms).toHaveLength(3)
  expect(fetch.mock.calls[0][0]).toMatch(/\/sync\/buildings\?solutionId=auckland/)
  expect(fetch.mock.calls[1][0]).toMatch(/\/sync\/locations\?solutionId=auckland.*&venueId=venue-1$/)
})

it('reports a failed request', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })))

  const { loadBuilding } = await fresh()
  await expect(loadBuilding('900')).rejects.toThrow('Map data request failed: 503')
})

// The building and campus lists as the outdoor map reads them (#125).
const listed = (code: string, name: string, venueId = 'venue-1', anchor = at(174.76005, -36.84995)) =>
  ({ ...building, id: `b-${code}`, administrativeId: code, venueId, buildingInfo: { name }, anchor })
const venue = (id: string, name: string) => ({ id, venueInfo: { name }, anchor: at(170, -40) })

it('lists campus buildings with their code and a name without the building-number prefix', () => {
  const { buildings } = toCampusMap([listed('900', 'B900 Test Hall'), listed('607_A', 'B607 Field Buildings - A'), listed('595', 'Hospital Underpass (595)')], [])
  expect(buildings).toEqual([
    { id: '900', code: '900', name: 'Test Hall', shape: [square(174.76, -36.85)], point: [174.76005, -36.84995] },
    expect.objectContaining({ code: '607_A', name: 'Field Buildings - A' }),
    expect.objectContaining({ code: '595', name: 'Hospital Underpass (595)' }),
  ])
})

it('leaves childcare centres off the campus map', () => {
  const { buildings } = toCampusMap([listed('900', 'B900 Test Hall'), listed('910', 'B910 Te Kohanga Reo'), listed('911', 'B911 Campus Early Childhood Centre')], [])
  expect(buildings.map((b) => b.code)).toEqual(['900'])
})

it('names each campus among its buildings, not at the source anchor', () => {
  const buildings = [
    listed('900', 'B900 A', 'v-1', at(174.0, -36.0)),
    listed('901', 'B901 B', 'v-1', at(174.2, -36.2)),
    listed('902', 'B902 C', 'v-1', at(174.1, -36.1)),
    // One building far away does not pull the name off the others.
    listed('903', 'B903 D', 'v-1', at(179.0, -30.0)),
    listed('904', 'B904 E', 'v-2', at(175.0, -37.0)),
  ]
  const { campuses } = toCampusMap(buildings, [venue('v-1', 'Test Campus'), venue('v-2', 'Test Station'), venue('v-3', 'Empty Campus')])
  expect(campuses.map((c) => c.name)).toEqual(['Test Campus', 'Test Station'])
  expect(campuses[0].point[0]).toBeCloseTo(174.15, 9)
  expect(campuses[0].point[1]).toBeCloseTo(-36.05, 9)
  expect(campuses[1].point).toEqual([175.0, -37.0])
})

it('rejects building or campus lists in the wrong shape', () => {
  expect(() => toCampusMap([{ ...listed('900', 'B900 Test Hall'), geometry: at(174.76, -36.85) }], [])).toThrow(MapDataError)
  expect(() => toCampusMap([], [{ id: 'v-1' }])).toThrow(MapDataError)
})

it('loads the buildings and campuses from the map source', async () => {
  const fetch = vi.fn((url: string) => Promise.resolve(Response.json(url.includes('/venues') ? [venue('venue-1', 'Test Campus')] : [listed('900', 'B900 Test Hall')])))
  vi.stubGlobal('fetch', fetch)

  const { loadCampusMap } = await fresh()
  const data = await loadCampusMap()
  expect(data.buildings.map((b) => b.code)).toEqual(['900'])
  expect(data.campuses.map((c) => c.name)).toEqual(['Test Campus'])
  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    expect.stringMatching(/\/sync\/buildings\?solutionId=auckland/),
    expect.stringMatching(/\/sync\/venues\?solutionId=auckland/),
  ])
})

// Loading a building: shared while the page is open, then saved on the device for a day (#124).
const sources = () => vi.fn((url: string) => Promise.resolve(Response.json(url.includes('/locations') ? locations : [otherBuilding, building])))
const tick = () => new Promise((resolve) => setTimeout(resolve, 20))

it('downloads a building once while the page is open', async () => {
  const fetch = sources()
  vi.stubGlobal('fetch', fetch)
  const { loadBuilding } = await fresh()

  const [first, second] = await Promise.all([loadBuilding('900'), loadBuilding('900')])
  await loadBuilding('900')

  expect(second).toBe(first)
  expect(fetch).toHaveBeenCalledTimes(2)
})

it('opens a building from the copy saved on the device, without downloading', async () => {
  vi.stubGlobal('fetch', sources())
  const first = await (await fresh()).loadBuilding('900')
  await tick()

  vi.resetModules()
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  const again = await (await fresh()).loadBuilding('900')

  expect(fetch).not.toHaveBeenCalled()
  expect(again).toEqual(first)
})

it('downloads again once the saved copy is a day old', async () => {
  vi.stubGlobal('fetch', sources())
  await (await fresh()).loadBuilding('900')
  await tick()

  vi.resetModules()
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 25 * 60 * 60 * 1000)
  const fetch = sources()
  vi.stubGlobal('fetch', fetch)
  await (await fresh()).loadBuilding('900')

  expect(fetch).toHaveBeenCalledTimes(2)
  vi.restoreAllMocks()
})

it('downloads as before where the browser cannot save', async () => {
  vi.stubGlobal('indexedDB', undefined)
  const fetch = sources()
  vi.stubGlobal('fetch', fetch)

  const data = await (await fresh()).loadBuilding('900')

  expect(data.rooms).toHaveLength(3)
  expect(fetch).toHaveBeenCalledTimes(2)
})

it('lets a caller stop waiting without cancelling the shared download', async () => {
  vi.stubGlobal('fetch', sources())
  const { loadBuilding } = await fresh()
  const controller = new AbortController()

  const stopped = loadBuilding('900', controller.signal)
  controller.abort()
  await expect(stopped).rejects.toThrow()
  expect((await loadBuilding('900')).rooms).toHaveLength(3)
})


it.each(['Female', 'Male', 'Unisex', 'Gender Diverse', 'Accessible', 'Shower', 'Squat'])(
  'preserves the official %s subtype for icons and details', (type) => {
    const data = toBuildingData(findBuilding([building], '900'), [location('wc', { type, name: 'WC' })], '900')
    expect(data.rooms[0]).toMatchObject({ kind: 'toilet', toiletType: type })
  },
)

it('does not infer a toilet subtype from a room name', () => {
  const data = toBuildingData(findBuilding([building], '900'), [location('unknown', { type: 'Unknown', name: 'Male WC' })], '900')
  expect(data.rooms[0]).toMatchObject({ kind: 'other', toiletType: null })
})

// The University's floor-plan pictures: MapsIndoors tiles, found through the building's campus.
const planVenue = (tilesUrl = 'https://tiles.example/plans/{style}/l{floor}/z{z}/x{x}/y{y}.png') =>
  ({ ...venue('venue-1', 'Test Campus'), tilesUrl, styles: [{ folder: 'default' }] })

it('finds the floor-plan tiles of each floor of a building', async () => {
  vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(Response.json(url.includes('/venues') ? [planVenue()] : [otherBuilding, building]))))
  const { loadFloorPlanSource } = await fresh()

  const plan = await loadFloorPlanSource('900')

  expect(plan.levels).toEqual(new Map([['900-1', '0'], ['900-0', '-10']]))
  expect(plan.tile('-10', 21, 5, 7)).toBe('https://tiles.example/plans/default/l-10/z21/x5/y7.png')
})

it('rejects floor-plan tiles that are not on a secure address', async () => {
  vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(Response.json(url.includes('/venues') ? [planVenue('http://tiles.example/{floor}')] : [building]))))
  const { loadFloorPlanSource } = await fresh()

  await expect(loadFloorPlanSource('900')).rejects.toThrow('Map data for the floor plans of campus venue-1 is not valid')
})

// The routing graph, in the MapsIndoors format: points are [lat, lng] × 10⁷ with their level and
// mapped properties; paths are [[from, to], [highway, context, distance in mm]].
const routeGraph = (graphId = 'graph-1') => ({
  graphId,
  nodeMapping: { properties: ['boundary', 'barrier'], values: [[], ['', 'gatebuilding']] },
  edgeMapping: { properties: ['highway', 'context', 'distance'], values: [['footway'], ['InsideBuilding', 'OutsideOnVenue'], []] },
  // An entrance on the south edge of building 900 (174.76–174.7601, -36.85–-36.8499), and a point outside.
  nodeData: [[-368500000, 1747600500, 0, 0, 1], [-368500300, 1747600500, 0, 0, 0]],
  edgeData: [[[0, 1], [0, 1, 3000]]],
})

it('finds where a building\'s entrances lead, by floor', async () => {
  const campus = { ...planVenue(), graphId: 'graph-1' }
  vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(Response.json(
    url.includes('/venues') ? [campus] : url.includes('/graph') ? [routeGraph('other'), routeGraph()] : [{ ...building, anchor: at(174.76005, -36.84995) }]))))
  const { loadEntrances } = await fresh()

  const entrances = await loadEntrances('900')

  expect(entrances).toEqual([{ floorId: '900-1', point: [174.76005, -36.85], to: null }])
})

it('finds a campus\'s outdoor paths and the entrances on them, for walking routes', async () => {
  const nursery = { ...building, id: 'b-nursery', administrativeId: '901', buildingInfo: { name: 'B901 Early Childhood Centre' } }
  vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(Response.json(
    url.includes('/venues') ? [{ ...planVenue(), graphId: 'graph-1' }] : url.includes('/graph') ? [routeGraph()] : [building, nursery]))))
  const { loadWalkingPaths } = await fresh()

  const walking = await loadWalkingPaths('900')

  expect(walking).toEqual({
    points: [[174.76005, -36.85], [174.76005, -36.85003]],
    paths: [{ from: 0, to: 1, metres: 3, stairs: false }],
    // The childcare centre shares the outline, but no route leads to it.
    doors: [{ point: 0, code: '900', floor: '1' }],
  })
})

it('finds a building\'s paths on each floor, with its entrances, for walks inside it', async () => {
  // Inside building 900 on floor 1 (level 0): from its south entrance north to a point in the middle.
  const graph = { ...routeGraph(), nodeData: [[-368500000, 1747600500, 0, 0, 1], [-368500800, 1747600500, 0, 0, 0], [-368499500, 1747600500, 0, 0, 0]],
    edgeData: [[[0, 1], [0, 1, 3000]], [[0, 2], [0, 0, 5000]]] }
  vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(Response.json(
    url.includes('/venues') ? [{ ...planVenue(), graphId: 'graph-1' }] : url.includes('/graph') ? [graph] : [{ ...building, anchor: at(174.76005, -36.84995) }]))))
  const { loadIndoorPaths } = await fresh()

  const indoor = await loadIndoorPaths('900')

  expect(indoor).toEqual({
    points: [[174.76005, -36.85], [174.76005, -36.84995]],
    floors: ['900-1', '900-1'],
    paths: [{ from: 0, to: 1, metres: 5, stairs: false }],
    levels: [{ id: '900-0', name: '0' }, { id: '900-1', name: '1' }],
    links: [],
    places: [{ point: 0, kind: 'entrance', to: null }],
  })
})

it('rejects a routing graph in the wrong shape', async () => {
  const campus = { ...planVenue(), graphId: 'graph-1' }
  vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(Response.json(
    url.includes('/venues') ? [campus] : url.includes('/graph') ? [{ ...routeGraph(), nodeData: 'none' }] : [{ ...building, anchor: at(174.76005, -36.84995) }]))))
  const { loadEntrances } = await fresh()

  await expect(loadEntrances('900')).rejects.toThrow('Map data for the routing graph of campus venue-1 is not valid')
})

it('never names a childcare centre as where an entrance leads', async () => {
  // Building 901 lies east of 900; a path leads from 900's east edge into it.
  const nursery = { ...building, id: 'b-nursery', administrativeId: '901', buildingInfo: { name: 'B901 Early Childhood Centre' },
    geometry: { type: 'Polygon', coordinates: square(174.7601, -36.85) }, anchor: at(174.76015, -36.84995) }
  const graph = { ...routeGraph(), nodeData: [[-368499500, 1747601000, 0, 0, 1], [-368499500, 1747601200, 0, 0, 0], [-368499500, 1747601500, 0, 0, 0]], edgeData: [[[0, 1], [0, 0, 3000]], [[1, 2], [0, 0, 3000]]] }
  vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(Response.json(
    url.includes('/venues') ? [{ ...planVenue(), graphId: 'graph-1' }] : url.includes('/graph') ? [graph] : [{ ...building, anchor: at(174.76005, -36.84995) }, nursery]))))
  const { loadEntrances } = await fresh()

  expect(await loadEntrances('900')).toEqual([])
})

it('rejects a routing graph with a path that has no length, or leads to a point that is not there', async () => {
  for (const edgeData of [[[[0, 1], [0, 1]]], [[[0, 9], [0, 1, 3000]]], [[[0, 1], [0, 1, -5]]]]) {
    vi.resetModules()
    vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(Response.json(
      url.includes('/venues') ? [{ ...planVenue(), graphId: 'graph-1' }] : url.includes('/graph') ? [{ ...routeGraph(), edgeData }] : [{ ...building, anchor: at(174.76005, -36.84995) }]))))
    const { loadEntrances } = await fresh()
    await expect(loadEntrances('900')).rejects.toThrow('routing graph')
  }
})

it('gives each room its agreed category, keeping what the source says (#301)', () => {
  const rooms = toBuildingData(findBuilding([building], '900'), [
    location('lib', { name: 'General Library', type: 'Library', externalId: '900-201', categories: { 'Things to do': 'Things to do' } }),
    location('kit', { name: 'Kitchen', type: 'Kitchen', externalId: '900-202' }),
    location('gym', { name: 'Recreation Centre', type: 'Gyms', externalId: '900-203', categories: { 'Things to do': 'Things to do', 'Student Services': 'Student services' } }),
    location('shop', { name: 'Campus Store', type: 'General Facility', externalId: '900-204', categories: { Shopping: 'Shopping' } }),
    location('off', { name: 'Office', type: 'Office Accommodation', externalId: '900-205', categories: { 'Learning spaces': 'Learning spaces' } }),
  ], '900').rooms

  expect(rooms.map((r) => [r.code, r.place])).toEqual([
    // A library shows with learning, not with things to do.
    ['900-201', { subtype: 'library', groups: ['learning'] }],
    // A kitchen with no category falls back to Student services, not to food.
    ['900-202', { subtype: 'kitchen', groups: ['services'] }],
    // Several source categories make one room in several groups.
    ['900-203', { subtype: 'gym', groups: ['services', 'things-to-do'] }],
    ['900-204', { subtype: 'retail', groups: ['shopping'] }],
    // An office is never a destination, whatever its category.
    ['900-205', null],
  ])
  expect(rooms[2].source).toEqual({ name: 'Recreation Centre', type: 'Gyms', categories: ['Things to do', 'Student Services'] })
})

it('lists only records the source publishes, and names generic ones by their type (#301)', () => {
  const rooms = toBuildingData(findBuilding([building], '900'), [
    location('hidden', { name: 'Tutorial Room', externalId: '900-301', status: 1 }),
    location('wc', { name: 'Nonasgn Rentable', type: 'Accessible', externalId: '900-302', categories: { 'Toilets and Showers': 'Toilets and Showers' } }),
    location('plain', { name: 'Unclassified Facilities', type: 'Unclassified Facilities', externalId: '900-303', categories: { 'Learning spaces': 'Learning spaces' } }),
  ], '900').rooms

  // Unpublished: still drawn, never listed.
  expect(rooms[0]).toMatchObject({ code: '900-301', place: null, name: 'Tutorial Room' })
  expect(rooms[1]).toMatchObject({ name: 'Toilet', place: { subtype: 'toilet', groups: ['toilets'] }, source: { name: 'Nonasgn Rentable' } })
  // A category does not rescue a record with only a generic name.
  expect(rooms[2]).toMatchObject({ name: 'Room', place: null })
})

it('rejects a location without its categories or publication status', () => {
  const { categories: _, ...withoutCategories } = location('r', {}).properties
  expect(() => toBuildingData(findBuilding([building], '900'), [{ ...location('r', {}), properties: withoutCategories }], '900')).toThrow(MapDataError)
})
