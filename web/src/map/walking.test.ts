import { describe, expect, it } from 'vitest'
import type { LngLat, Shape } from '../shared/types'
import type { RouteGraph } from './entrances'
import { distance } from './paths'
import { describeStep, findRoute, walkingPaths, type PathBuilding, type Route, type WalkingPaths } from './walking'

// Made-up paths and buildings near 174.76 E, 36.85 S. No University data is stored here.
const M_LNG = 1 / (111_320 * Math.cos((36.85 * Math.PI) / 180))
const M_LAT = 1 / 111_320
const at = (x: number, y: number): LngLat => [174.76 + x * M_LNG, -36.85 + y * M_LAT]
const box = (x0: number, y0: number, x1: number, y1: number): Shape => [[[at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), at(x0, y0)]]]

/** Paths between points on a plan in metres; each path's length is its straight length unless given. */
function paths(points: [number, number][], links: [from: number, to: number, stairs?: boolean][], doors: WalkingPaths['doors']): WalkingPaths {
  return {
    points: points.map(([x, y]) => at(x, y)),
    paths: links.map(([from, to, stairs = false]) => ({ from, to, stairs, metres: Math.hypot(points[to][0] - points[from][0], points[to][1] - points[from][1]) })),
    doors,
  }
}

const found = (route: ReturnType<typeof findRoute>): Route => {
  if (!route.found) throw new Error(`No route: ${route.reason}`)
  return route
}
// Building 900's own point, inside it; its entrance is at (100, 60).
const hall = { point: at(100, 70), building: '900' }
const names = (code: string) => ({ '900': 'Test Hall', '901': 'Test Commons' })[code] ?? code

describe('walkingPaths', () => {
  const building: PathBuilding = { code: '900', shape: box(0, 0, 20, 20), floors: { '0': 'G', '10': '1' } }
  const graph = (barriers: string[], levels: number[], outside: boolean[]): RouteGraph => ({
    nodes: [at(10, 0), at(10, -10), at(40, -10)].map((point, i) => ({ point, level: levels[i] ?? 0, barrier: barriers[i] ?? '' })),
    edges: [{ from: 0, to: 1, outside: outside[0], stairs: false, lift: false, metres: 10 }, { from: 1, to: 2, outside: outside[1], stairs: true, lift: false, metres: 30 }],
  })

  it('keeps only the outdoor paths, with the entrances of each building on them', () => {
    const walking = walkingPaths(graph(['gatebuilding'], [0], [true, true]), [building])

    expect(walking.points).toEqual([at(10, 0), at(10, -10), at(40, -10)])
    expect(walking.paths).toEqual([{ from: 0, to: 1, metres: 10, stairs: false }, { from: 1, to: 2, metres: 30, stairs: true }])
    expect(walking.doors).toEqual([{ point: 0, code: '900', floor: 'G' }])
  })

  it('leaves out indoor paths, and gates on a level the building does not have', () => {
    const walking = walkingPaths(graph(['gatebuilding', '', 'gatebuilding'], [20, 0, 0], [true, false]), [building])

    expect(walking.paths).toHaveLength(1)
    expect(walking.doors).toEqual([])
  })
})

describe('findRoute', () => {
  // An L of paths: west to east along y = 0, then north along x = 100 to a door of 900 at (100, 60).
  const l = paths([[0, 0], [50, 0], [100, 0], [100, 30], [100, 60]], [[0, 1], [1, 2], [2, 3], [3, 4]], [{ point: 4, code: '900', floor: 'G' }])

  it('walks along the paths to the building\'s entrance, with directions', () => {
    const route = found(findRoute(l, { point: at(10, -5), building: null }, hall))

    expect(route.line[0][0]).toBeCloseTo(at(10, 0)[0], 9)
    expect(route.line.at(-1)).toEqual(at(100, 60))
    expect(route.end).toEqual(at(100, 60))
    expect(route.metres).toBeCloseTo(150, 0)
    expect(route.minutes).toBe(2)
    // The chosen point is 5 m off the path: that bit is shown apart, not as the walk.
    expect(route.approach).toEqual([at(10, -5), route.line[0]])
    expect(route.steps.map((s) => describeStep(s, names))).toEqual([
      'Head east for 90 m',
      'Turn left and walk 60 m',
      'Arrive at the level G entrance of Test Hall',
    ])
  })

  it('takes the nearer of two entrances', () => {
    const two = { ...l, doors: [...l.doors, { point: 2, code: '900', floor: '1' }] }

    const route = found(findRoute(two, { point: at(10, 0), building: null }, hall))

    expect(route.end).toEqual(at(100, 0))
    expect(route.steps.at(-1)).toEqual({ kind: 'arrive', code: '900', floor: '1' })
  })

  it('leaves the building the walk starts in by its entrance', () => {
    const from = { ...l, doors: [...l.doors, { point: 0, code: '901', floor: '2' }] }

    const route = found(findRoute(from, { point: at(-5, 3), building: '901' }, hall))

    expect(route.approach).toBeNull()
    expect(route.line[0]).toEqual(at(0, 0))
    expect(describeStep(route.steps[0], names)).toBe('Leave Test Commons by its level 2 entrance')
  })

  it('says when the walk takes outdoor steps', () => {
    const stairs = paths([[0, 0], [100, 0], [100, 40]], [[0, 1], [1, 2, true]], [{ point: 2, code: '900', floor: 'G' }])

    const route = found(findRoute(stairs, { point: at(0, 0), building: null }, hall))

    expect(describeStep(route.steps[1], names)).toBe('Turn left and walk 40 m, taking the steps')
  })

  it('does not count small jogs in a path as turns', () => {
    const wiggly = paths([[0, 0], [40, 0], [42, 3], [44, 0], [100, 0]], [[0, 1], [1, 2], [2, 3], [3, 4]], [{ point: 4, code: '900', floor: 'G' }])

    const route = found(findRoute(wiggly, { point: at(0, 0), building: null }, hall))

    expect(route.steps.map((s) => s.kind)).toEqual(['head', 'arrive'])
  })

  it('finds no route, and draws no line, where no path joins the start to the building', () => {
    const apart = paths([[0, 0], [50, 0], [100, 0], [150, 0]], [[0, 1], [2, 3]], [{ point: 3, code: '900', floor: 'G' }])

    expect(findRoute(apart, { point: at(0, 0), building: null }, hall)).toEqual({ found: false, reason: 'not-connected' })
  })

  it('finds no route from a start far from every path', () => {
    expect(findRoute(l, { point: at(0, -200), building: null }, hall)).toEqual({ found: false, reason: 'too-far' })
  })

  it('goes as near as the paths come to a building with no entrance on them', () => {
    const route = found(findRoute(l, { point: at(0, 0), building: null }, { point: at(50, 6), building: '901' }))

    expect(route.after).toEqual([at(50, 0), at(50, 6)])
    expect(describeStep(route.steps.at(-1)!, names)).toBe('Arrive by Test Commons')
  })

  it('walks between two points on the map, either way', () => {
    const there = found(findRoute(l, { point: at(0, 0), building: null }, { point: at(100, 30), building: null }))
    const back = found(findRoute(l, { point: at(100, 30), building: null }, { point: at(0, 0), building: null }))

    expect(there.metres).toBeCloseTo(130, 0)
    expect(back.metres).toBeCloseTo(130, 0)
    expect(describeStep(there.steps.at(-1)!, names)).toBe('Arrive at your destination')
  })

  it('walks out of a building to a point', () => {
    const route = found(findRoute(l, hall, { point: at(0, 0), building: null }))

    expect(describeStep(route.steps[0], names)).toBe('Leave Test Hall by its level G entrance')
  })

  it('does not go round by a path\'s end when both ends are on the path', () => {
    const one = paths([[0, 0], [100, 0]], [[0, 1]], [])
    const route = found(findRoute(one, { point: at(40, 0), building: null }, { point: at(60, 0), building: null }))
    expect(route.metres).toBeCloseTo(20, 0)
  })

  it('counts the stretch on from a path\'s point to the end, so a point reached first is not taken if it leaves further to go', () => {
    // From S, A is 300 m and B about 316 m; the end is on A–B, 10 m from B.
    const two = paths([[0, 0], [100, 0], [0, -300]], [[0, 1], [2, 0], [2, 1]], [])
    const route = found(findRoute(two, { point: at(0, -300), building: null }, { point: at(90, 0), building: null }))
    expect(route.metres).toBeCloseTo(326, 0)
  })

  it('says so when both ends are in the same building, or the same place', () => {
    expect(findRoute(l, { point: at(100, 70), building: '900' }, hall)).toEqual({ found: false, reason: 'already-there' })
    expect(findRoute(l, { point: at(0, 0), building: null }, { point: at(3, 3), building: null })).toEqual({ found: false, reason: 'already-there' })
  })
})

describe('distance', () => {
  it('rounds as people say distances', () => {
    expect(distance(2)).toBe('5 m')
    expect(distance(43)).toBe('45 m')
    expect(distance(147)).toBe('150 m')
    expect(distance(1260)).toBe('1.3 km')
  })
})
