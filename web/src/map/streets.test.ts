import { describe, expect, it } from 'vitest'
import type { LngLat } from '../shared/types'
import { withStreets, walkable } from './streets'
import { findRoute, type WalkingPaths } from './walking'

// Made-up paths and streets near 174.76 E, 36.85 S. No University or map data is stored here.
const M_LNG = 1 / (111_320 * Math.cos((36.85 * Math.PI) / 180))
const M_LAT = 1 / 111_320
const at = (x: number, y: number): LngLat => [174.76 + x * M_LNG, -36.85 + y * M_LAT]

// Two pieces of campus path that do not meet: one from a start at (0, 0) east to (40, 0), and one
// from (120, 2) to a door of building 900 at (120, 30). A street runs east along y = -5.
const campus: WalkingPaths = {
  points: [at(0, 0), at(40, 0), at(120, 2), at(120, 30)],
  paths: [{ from: 0, to: 1, metres: 40, stairs: false }, { from: 2, to: 3, metres: 28, stairs: false }],
  doors: [{ point: 3, code: '900', floor: 'G' }],
}
const street = { points: [at(-20, -5), at(60, -5), at(200, -5)], stairs: false }

describe('withStreets', () => {
  it('joins pieces of campus path that only a street links', () => {
    expect(findRoute(campus, { point: at(0, 0), building: null }, { point: at(120, 40), building: '900' })).toEqual({ found: false, reason: 'not-connected' })

    const route = findRoute(withStreets(campus, [street]), { point: at(0, 0), building: null }, { point: at(120, 40), building: '900' })

    expect(route.found).toBe(true)
    if (route.found) expect(route.metres).toBeLessThan(170)
  })

  it('joins a street only to campus points beside it', () => {
    const far = { points: [at(-20, -40), at(200, -40)], stairs: false }

    expect(findRoute(withStreets(campus, [far]), { point: at(0, 0), building: null }, { point: at(120, 40), building: '900' })).toEqual({ found: false, reason: 'not-connected' })
  })

  it('makes one street of the pieces the map tiles cut it into', () => {
    const halves = [{ points: [at(-20, -5), at(60, -5)], stairs: false }, { points: [at(60.4, -5), at(200, -5)], stairs: false }]

    expect(findRoute(withStreets(campus, halves), { point: at(0, 0), building: null }, { point: at(120, 40), building: '900' }).found).toBe(true)
  })
})

describe('walkable', () => {
  it('takes streets and footpaths, but not motorways, railways, indoor corridors or ways closed to people on foot', () => {
    expect(walkable({ class: 'secondary' })).toBe(true)
    expect(walkable({ class: 'path', subclass: 'footway' })).toBe(true)
    expect(walkable({ class: 'service', access: 'no', foot: 'yes' })).toBe(true)
    expect(walkable({ class: 'motorway' })).toBe(false)
    expect(walkable({ class: 'rail', subclass: 'rail' })).toBe(false)
    expect(walkable({ class: 'path', subclass: 'corridor' })).toBe(false)
    expect(walkable({ class: 'service', access: 'no' })).toBe(false)
    expect(walkable({ class: 'minor', foot: 'no' })).toBe(false)
  })
})
