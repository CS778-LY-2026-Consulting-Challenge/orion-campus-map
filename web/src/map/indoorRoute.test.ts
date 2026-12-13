import { describe, expect, it } from 'vitest'
import type { LngLat, Shape } from '../shared/types'
import type { RouteGraph } from './entrances'
import { describeIndoorStep, findIndoorRoute, indoorPaths, placeChoices, type IndoorEnd, type IndoorRoute } from './indoorRoute'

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

describe('findIndoorRoute', () => {
  const G = '900-G'
  const words = (route: IndoorRoute) => route.steps.map(describeIndoorStep)

  it('walks from an entrance to a room, with directions', () => {
    const route = found(findIndoorRoute(indoor, { place: place('entrance', G) }, roomA, G))

    expect(route.line).toEqual([at(0, 10), at(10, 10), at(30, 10), at(30, 20)])
    expect(route.metres).toBeCloseTo(40, 0)
    expect(words(route)).toEqual(['Start at the west entrance', 'Walk 30 m', 'Turn left and walk 10 m', 'Arrive at Room A'])
  })

  it('walks the other way, from a room out to the entrance', () => {
    const route = found(findIndoorRoute(indoor, roomA, { place: place('entrance', G) }, G))

    expect(route.line).toEqual([at(30, 20), at(30, 10), at(10, 10), at(0, 10)])
    expect(words(route)).toEqual(['Leave Room A', 'Walk 10 m', 'Turn right and walk 30 m', 'Arrive at the west entrance'])
  })

  it('walks from a spot chosen on the floor, joining the nearest path', () => {
    const route = found(findIndoorRoute(indoor, spot(12, 12), roomA, G))

    expect(route.before).toEqual([at(12, 12), route.line[0]])
    expect(words(route)[0]).toBe('Start at the spot you chose')
  })

  it('walks to a facility, to the path nearest it', () => {
    const printer: IndoorEnd = { kind: 'facility', floorId: G, shape: null, point: at(31, 12), name: 'the printer' }
    const route = found(findIndoorRoute(indoor, { place: place('lift', G) }, printer, G))

    expect(route.after).toEqual([route.line.at(-1), at(31, 12)])
    expect(words(route)[0]).toBe('Start at the lift')
    expect(words(route).at(-1)).toBe('Arrive at the printer')
  })

  it('says so when both ends are the same room', () => {
    expect(findIndoorRoute(indoor, roomA, { ...roomA }, G)).toEqual({ found: false, reason: 'already-there' })
  })

  it('holds a facility to the paths beside it, not to how far a tapped spot may be', () => {
    const off: IndoorEnd = { kind: 'facility', floorId: G, shape: null, point: at(20, 22), name: 'the printer' }
    expect(findIndoorRoute(indoor, { place: place('entrance', G) }, off, G)).toEqual({ found: false, reason: 'no-paths' })
    expect(findIndoorRoute(indoor, { place: place('entrance', G) }, { ...off, kind: 'spot' }, G).found).toBe(true)
  })

  it('walks straight along a corridor between two spots on it', () => {
    const route = found(findIndoorRoute(indoor, spot(12, 10), spot(18, 10), G))
    expect(route.metres).toBeCloseTo(6, 0)
  })

  it('never changes floor', () => {
    expect(findIndoorRoute(indoor, { place: place('lift', '900-1') }, roomA, G)).toEqual({ found: false, reason: 'not-connected' })
  })

  it('finds no route where nothing joins the two on the floor', () => {
    const store: IndoorEnd = { kind: 'room', floorId: G, shape: box(36, 0, 40, 8), point: at(38, 4), name: 'Store' }

    expect(findIndoorRoute(indoor, { place: place('entrance', G) }, store, G)).toEqual({ found: false, reason: 'not-connected' })
  })

  it('finds no route to a place the paths do not reach, or from a spot far from them', () => {
    const far: IndoorEnd = { kind: 'room', floorId: '900-1', shape: box(30, 25, 40, 30), point: at(35, 28), name: 'Room B' }
    expect(findIndoorRoute(indoor, { place: place('lift', '900-1') }, far, '900-1')).toEqual({ found: false, reason: 'no-paths' })
    expect(findIndoorRoute(indoor, spot(2, 28), roomA, G)).toEqual({ found: false, reason: 'too-far' })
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
