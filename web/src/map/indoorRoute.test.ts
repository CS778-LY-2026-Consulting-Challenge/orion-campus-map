import { describe, expect, it } from 'vitest'
import type { LngLat, Shape } from '../shared/types'
import type { RouteGraph } from './entrances'
import type { Facility, Room } from '../shared/types'
import { describeIndoorStep, findIndoorRoute, indoorPaths, landmarksOf, placeChoices, type IndoorEnd, type IndoorRoute } from './indoorRoute'
import { placed } from '../test/placed'

// A made-up building near 174.76 E, 36.85 S, 40 m by 30 m, with two floors. No University data is stored here.
const M_LNG = 1 / (111_320 * Math.cos((36.85 * Math.PI) / 180))
const M_LAT = 1 / 111_320
const at = (x: number, y: number): LngLat => [174.76 + x * M_LNG, -36.85 + y * M_LAT]
const box = (x0: number, y0: number, x1: number, y1: number): Shape => [[[at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), at(x0, y0)]]]
const outline = box(0, 0, 40, 30)
const building = { code: '900', floors: { '0': { name: 'G', shape: outline }, '10': { name: '1', shape: outline } } }

// Ground floor: an entrance on the west wall, a corridor east, then north into room A. A lift
// and stairs go up to floor 1, where a short corridor leaves each. A store room in the east
// corner has paths of its own only.
const nodes: [x: number, y: number, level: number, barrier?: string][] = [
  [0, 10, 0, 'gatebuilding'], [10, 10, 0], [30, 10, 0], [30, 20, 0], [20, 5, 0], [20, 5, 10], [5, 5, 0], [5, 5, 10], [60, 10, 0], [38, 2, 0], [38, 6, 0], [20, 15, 10], [5, 15, 10],
]
const edges: [from: number, to: number, kind?: 'outside' | 'lift' | 'stairs'][] = [
  [0, 1], [1, 2], [2, 3], [1, 4], [4, 5, 'lift'], [6, 7, 'stairs'], [6, 1], [0, 8, 'outside'], [9, 10], [5, 11], [7, 12],
]
const graph: RouteGraph = {
  nodes: nodes.map(([x, y, level, barrier = '']) => ({ point: at(x, y), level, barrier })),
  edges: edges.map(([from, to, kind]) => ({ from, to, outside: kind === 'outside', lift: kind === 'lift', stairs: kind === 'stairs', metres: Math.hypot(nodes[to][0] - nodes[from][0], nodes[to][1] - nodes[from][1]) })),
}
const indoor = indoorPaths(graph, building, [{ level: 0, point: at(0, 10), to: null }])
const roomA: IndoorEnd = { kind: 'room', floorId: '900-G', shape: box(25, 18, 35, 26), point: at(30, 22), name: 'Room A' }
const spot = (x: number, y: number): IndoorEnd => ({ kind: 'spot', floorId: '900-G', shape: null, point: at(x, y), name: 'the spot you chose' })
const found = (route: ReturnType<typeof findIndoorRoute>): IndoorRoute => {
  if (!route.found) throw new Error(`No route: ${route.reason}`)
  return route
}
const place = (kind: string, floorId: string) => indoor.places.findIndex((p) => p.kind === kind && indoor.floors[p.point] === floorId)

describe('indoorPaths', () => {
  it('leaves out points with no path on their floor, such as a lift\'s copy that only links to the lift', () => {
    const copy = { ...graph, nodes: [...graph.nodes, { point: at(20, 5), level: 0, barrier: '' }, { point: at(20, 5), level: 10, barrier: '' }],
      edges: [...graph.edges, { from: 13, to: 14, outside: false, lift: true, stairs: false, metres: 4 }] }

    const withCopy = indoorPaths(copy, building, [])

    expect(withCopy.points).toHaveLength(12)
    expect(withCopy.places.filter((p) => p.kind === 'lift')).toHaveLength(2)
  })

  it('keeps the paths on each floor, and marks the entrances, lifts and stairs', () => {
    expect(indoor.points).toHaveLength(12)
    expect(indoor.points).not.toContainEqual(at(60, 10))
    // The lift, the stairs and the path outside are not walks on one floor.
    expect(indoor.paths).toHaveLength(8)
    expect(indoor.places.map((p) => [p.kind, indoor.floors[p.point]])).toEqual([
      ['entrance', '900-G'], ['lift', '900-G'], ['lift', '900-1'], ['stairs', '900-G'], ['stairs', '900-1'],
    ])
  })
})

describe('indoorPaths across gaps', () => {
  it('joins pieces of a floor\'s paths that end within 3 m of each other, and not further apart', () => {
    // Two corridors on one floor: the second starts 2.5 m past the first's end, a third 5 m past the second's.
    const gappy: RouteGraph = {
      nodes: [[0, 0], [10, 0], [12.5, 0], [20, 0], [25, 0], [30, 0]].map(([x, y]) => ({ point: at(x, y), level: 0, barrier: '' })),
      edges: [[0, 1], [2, 3], [4, 5]].map(([from, to]) => ({ from, to, outside: false, lift: false, stairs: false, metres: 10 })),
    }
    const joined = indoorPaths(gappy, { code: '902', floors: { '0': { name: '0', shape: box(-1, -1, 31, 1) } } }, [])
    const spot = (x: number): IndoorEnd => ({ kind: 'spot', floorId: '902-0', shape: null, point: at(x, 0), name: 'the spot you chose' })

    expect(findIndoorRoute(joined, spot(2), spot(18)).found).toBe(true)
    expect(findIndoorRoute(joined, spot(2), spot(28))).toEqual({ found: false, reason: 'not-connected' })
  })
})

describe('findIndoorRoute', () => {
  const G = '900-G'
  const words = (route: IndoorRoute) => route.steps.map(describeIndoorStep)

  it('walks from an entrance to a room, with directions', () => {
    const route = found(findIndoorRoute(indoor, { place: place('entrance', G) }, roomA))

    expect(route.legs[0].line).toEqual([at(0, 10), at(10, 10), at(30, 10), at(30, 20)])
    expect(route.metres).toBeCloseTo(40, 0)
    expect(words(route)).toEqual(['Start at the west entrance', 'Walk 30 m', 'Turn left and walk 10 m', 'Arrive at Room A'])
  })

  it('walks the other way, from a room out to the entrance', () => {
    const route = found(findIndoorRoute(indoor, roomA, { place: place('entrance', G) }))

    expect(route.legs[0].line).toEqual([at(30, 20), at(30, 10), at(10, 10), at(0, 10)])
    expect(words(route)).toEqual(['Leave Room A', 'Walk 10 m', 'Turn right and walk 30 m', 'Arrive at the west entrance'])
  })

  it('walks from a spot chosen on the floor, joining the nearest path', () => {
    const route = found(findIndoorRoute(indoor, spot(12, 12), roomA))

    expect(route.before).toEqual([at(12, 12), route.legs[0].line[0]])
    expect(words(route)[0]).toBe('Start at the spot you chose')
  })

  it('walks to a facility, to the path nearest it', () => {
    const printer: IndoorEnd = { kind: 'facility', floorId: G, shape: null, point: at(31, 12), name: 'the printer' }
    const route = found(findIndoorRoute(indoor, { place: place('lift', G) }, printer))

    expect(route.after).toEqual([route.legs[0].line.at(-1), at(31, 12)])
    expect(words(route)[0]).toBe('Start at the lift')
    expect(words(route).at(-1)).toBe('Arrive at the printer')
  })

  it('says so when both ends are the same room', () => {
    expect(findIndoorRoute(indoor, roomA, { ...roomA })).toEqual({ found: false, reason: 'already-there' })
  })

  it('holds a facility to the paths beside it, not to how far a tapped spot may be', () => {
    const off: IndoorEnd = { kind: 'facility', floorId: G, shape: null, point: at(20, 22), name: 'the printer' }
    expect(findIndoorRoute(indoor, { place: place('entrance', G) }, off)).toEqual({ found: false, reason: 'no-paths' })
    expect(findIndoorRoute(indoor, { place: place('entrance', G) }, { ...off, kind: 'spot' }).found).toBe(true)
  })

  it('walks straight along a corridor between two spots on it', () => {
    const route = found(findIndoorRoute(indoor, spot(12, 10), spot(18, 10)))
    expect(route.metres).toBeCloseTo(6, 0)
  })

  it('goes up by the lift to a corridor only the lift reaches, and walks on from it', () => {
    const roomB: IndoorEnd = { kind: 'room', floorId: '900-1', shape: box(17, 14, 23, 20), point: at(20, 17), name: 'Room B' }
    const route = found(findIndoorRoute(indoor, { place: place('entrance', G) }, roomB))

    expect(route.legs).toEqual([
      { floorId: G, line: [at(0, 10), at(10, 10), at(20, 5)] },
      { floorId: '900-1', line: [at(20, 5), at(20, 15)] },
    ])
    expect(route.metres).toBeCloseTo(20 + Math.hypot(10, 5), 0)
    expect(words(route)).toEqual(['Start at the west entrance', 'Walk 20 m', 'Take the lift up to Floor 1', 'Walk 10 m', 'Arrive at Room B'])
  })

  it('takes the stairs where only the stairs go, and says when stairs are avoided', () => {
    const stairsSide: IndoorEnd = { kind: 'spot', floorId: '900-1', shape: null, point: at(5, 15), name: 'the spot you chose' }
    const route = found(findIndoorRoute(indoor, { place: place('entrance', G) }, stairsSide))

    expect(route.legs.map((leg) => leg.floorId)).toEqual([G, '900-1'])
    expect(words(route)).toContain('Take the stairs up to Floor 1')
    expect(findIndoorRoute(indoor, { place: place('entrance', G) }, stairsSide, { avoidStairs: true })).toEqual({ found: false, reason: 'stairs-only' })
  })

  it('starts at a lift on another floor and walks down to the entrance', () => {
    const route = found(findIndoorRoute(indoor, { place: place('lift', '900-1') }, { place: place('entrance', G) }))

    expect(route.legs.map((leg) => leg.floorId)).toEqual(['900-1', G])
    expect(words(route)).toEqual(['Start at the lift', 'Take the lift down to Floor G', 'Walk 20 m', 'Arrive at the west entrance'])
  })

  it('names a landmark at a turn beside it, and not one further away', () => {
    const toilets = { floorId: G, name: 'the toilets', shape: box(31, 6, 35, 9), point: at(33, 7) }
    const cafe = { floorId: G, name: 'Café', shape: box(20, 20, 24, 24), point: at(22, 22) }
    const route = found(findIndoorRoute(indoor, { place: place('entrance', G) }, roomA, { landmarks: [cafe, toilets] }))

    expect(words(route)).toEqual(['Start at the west entrance', 'Walk 30 m', 'Turn left at the toilets and walk 10 m', 'Arrive at Room A'])
  })

  it('finds no route where nothing joins the two on the floor', () => {
    const store: IndoorEnd = { kind: 'room', floorId: G, shape: box(36, 0, 40, 8), point: at(38, 4), name: 'Store' }

    expect(findIndoorRoute(indoor, { place: place('entrance', G) }, store)).toEqual({ found: false, reason: 'not-connected' })
  })

  it('finds no route to a place the paths do not reach, or from a spot far from them', () => {
    const far: IndoorEnd = { kind: 'room', floorId: '900-1', shape: box(30, 25, 40, 30), point: at(35, 28), name: 'Room B' }
    expect(findIndoorRoute(indoor, { place: place('lift', '900-1') }, far)).toEqual({ found: false, reason: 'no-paths' })
    expect(findIndoorRoute(indoor, spot(2, 28), roomA)).toEqual({ found: false, reason: 'too-far' })
  })
})

describe('findIndoorRoute between several floors', () => {
  // A made-up tower of three floors, each a 10 m corridor with a lift at its west end and stairs at its east end.
  const tower = { code: '901', floors: { '0': { name: '0', shape: box(-1, -1, 11, 1) }, '10': { name: '1', shape: box(-1, -1, 11, 1) }, '20': { name: '2', shape: box(-1, -1, 11, 1) } } }
  const levels = [0, 10, 20]
  const towerGraph: RouteGraph = {
    nodes: levels.flatMap((level) => [{ point: at(0, 0), level, barrier: '' }, { point: at(10, 0), level, barrier: '' }]),
    edges: [
      ...levels.map((_, k) => ({ from: 2 * k, to: 2 * k + 1, outside: false, lift: false, stairs: false, metres: 10 })),
      ...[0, 1].flatMap((k) => [
        { from: 2 * k, to: 2 * k + 2, outside: false, lift: true, stairs: false, metres: 4 },
        { from: 2 * k + 1, to: 2 * k + 3, outside: false, lift: false, stairs: true, metres: 4 },
      ]),
    ],
  }
  const paths = indoorPaths(towerGraph, tower, [])
  const middle = (floorId: string): IndoorEnd => ({ kind: 'spot', floorId, shape: null, point: at(5, 0), name: 'the spot you chose' })
  const changes = (route: IndoorRoute) => route.steps.filter((step) => step.kind === 'floor').map(describeIndoorStep)

  it('keeps the lifts and stairs between floors, and the floors from the bottom up', () => {
    expect(paths.links.map((link) => link.kind)).toEqual(['lift', 'stairs', 'lift', 'stairs'])
    expect(paths.levels).toEqual([{ id: '901-0', name: '0' }, { id: '901-1', name: '1' }, { id: '901-2', name: '2' }])
  })

  it('takes the stairs for one floor and the lift for two', () => {
    expect(changes(found(findIndoorRoute(paths, middle('901-0'), middle('901-1'))))).toEqual(['Take the stairs up to Floor 1'])
    expect(changes(found(findIndoorRoute(paths, middle('901-0'), middle('901-2'))))).toEqual(['Take the lift up to Floor 2'])
    expect(changes(found(findIndoorRoute(paths, middle('901-2'), middle('901-1'))))).toEqual(['Take the stairs down to Floor 1'])
  })

  it('takes the lift for one floor when stairs are avoided', () => {
    const route = found(findIndoorRoute(paths, middle('901-0'), middle('901-1'), { avoidStairs: true }))
    expect(changes(route)).toEqual(['Take the lift up to Floor 1'])
    expect(route.legs.map((leg) => leg.floorId)).toEqual(['901-0', '901-1'])
  })

  it('counts the floors a walk climbs by stairs', () => {
    const stairsOnly = { ...towerGraph, edges: towerGraph.edges.filter((e) => !e.lift) }
    const route = found(findIndoorRoute(indoorPaths(stairsOnly, tower, []), middle('901-0'), middle('901-2')))
    expect(changes(route)).toEqual(['Take the stairs up 2 floors to Floor 2'])
  })
})

describe('landmarksOf', () => {
  const room = (kind: Room['kind'], name: string, code: string | null = null): Room =>
    ({ id: name, floorId: '900-G', code, name, kind, toiletType: null, ...placed(kind, name), shape: box(0, 0, 2, 2), point: at(1, 1), details: null })
  const facility = (type: Facility['type'], quantity: number) => ({ id: type, type, floorId: '900-G', roomId: null, point: at(3, 3), name: 'x', details: null, quantity, version: 1,
    state: { condition: 'unknown', presence: 'unknown', faultyCount: null, updatedAt: null } }) as Facility

  it('names lifts, stairs, toilets, cafés and services, and the team\'s facilities', () => {
    const rooms = [room('lift', 'Elevator'), room('stairs', 'Stairs'), room('toilet', 'Female'), room('food', 'Gong Cha'), room('service', 'NZ Post'),
      room('office', 'Office'), room('service', '900-101', '900-101'), room('other', 'Store')]
    const facilities = [facility('microwave', 3), facility('water', 1), facility('printer', 1), facility('other', 1)]

    expect(landmarksOf(rooms, facilities).map((l) => l.name)).toEqual(['the lift', 'the stairs', 'the toilets', 'Gong Cha', 'NZ Post', 'the microwaves', 'the water fountain', 'the printer'])
  })
})

describe('placeChoices', () => {
  it('numbers entrances on the same side of the floor', () => {
    const two = indoorPaths(graph, building, [{ level: 0, point: at(0, 10), to: null }, { level: 0, point: at(10, 10), to: null }])
    expect(placeChoices(two, '900-G', roomA.point).map((c) => c.label).slice(0, 2)).toEqual(['West entrance', 'West entrance 2'])
  })

  it('offers the floor\'s entrances and its nearest lift and stairs', () => {
    expect(placeChoices(indoor, '900-G', roomA.point).map((c) => c.label)).toEqual(['West entrance', 'Nearest lift', 'Nearest stairs'])
    expect(placeChoices(indoor, '900-1', roomA.point).map((c) => c.label)).toEqual(['Nearest lift', 'Nearest stairs'])
  })
})
