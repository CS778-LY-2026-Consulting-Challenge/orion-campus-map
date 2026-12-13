import { describe, expect, it } from 'vitest'
import type { LngLat, Shape } from '../shared/types'
import { findEntrances, type RouteGraph } from './entrances'

// Made-up buildings and paths near 174.76 E, 36.85 S. No University data is stored here.
// A metre is about 0.0000112 degrees of longitude and 0.000009 of latitude here.
const M_LNG = 1 / 89_000
const M_LAT = 1 / 111_000
const at = (x: number, y: number): LngLat => [174.76 + x * M_LNG, -36.85 + y * M_LAT]
const box = (x0: number, y0: number, x1: number, y1: number): Shape => [[[at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), at(x0, y0)]]]

// Building A runs 0–20 m east; building B sits against its east side, 20–40 m.
const A = { code: '900', shape: box(0, 0, 20, 20), levels: [0, 10] }
const B = { code: '901', name: 'Test Commons', shape: box(20, 0, 40, 20) }

function graph(nodes: [x: number, y: number, level: number, barrier: string][], edges: [from: number, to: number, outside: boolean][]): RouteGraph {
  return {
    nodes: nodes.map(([x, y, level, barrier]) => ({ point: at(x, y), level, barrier })),
    edges: edges.map(([from, to, outside]) => ({ from, to, outside, stairs: false, lift: false, metres: 3 })),
  }
}

describe('findEntrances', () => {
  it('finds an entrance to the outside, on its floor', () => {
    const g = graph([[10, 0, 0, 'gatebuilding'], [10, 2, 0, ''], [10, -3, 0, '']], [[0, 1, false], [0, 2, true]])

    expect(findEntrances(g, A, [B])).toEqual([{ level: 0, point: at(10, 0), to: null }])
  })

  it('names the building a link leads into', () => {
    const g = graph([[20, 10, 10, 'gatebuilding'], [18, 10, 10, ''], [23, 10, 10, ''], [26, 10, 10, '']], [[0, 1, false], [0, 2, false], [2, 3, false]])

    expect(findEntrances(g, A, [B])).toEqual([{ level: 10, point: at(20, 10), to: { code: '901', name: 'Test Commons' } }])
  })

  it('leaves out a gate that only leads further inside the building', () => {
    const g = graph([[10, 19, 0, 'gatebuilding'], [10, 17, 0, ''], [8, 15, 0, '']], [[0, 1, false], [1, 2, false]])

    expect(findEntrances(g, A, [B])).toEqual([])
  })

  it('shows a doorway with several gates once', () => {
    const g = graph([[10, 0, 0, 'gatebuilding'], [11, 0, 0, 'gatebuilding'], [10, -3, 0, ''], [11, -3, 0, '']], [[0, 2, true], [1, 3, true]])

    expect(findEntrances(g, A, [B])).toHaveLength(1)
  })

  it('leaves out entrances of other buildings and on floors the building does not show', () => {
    const g = graph([[30, 0, 0, 'gatebuilding'], [30, -3, 0, ''], [10, 0, 20, 'gatebuilding'], [10, -3, 20, '']], [[0, 1, true], [2, 3, true]])

    expect(findEntrances(g, A, [B])).toEqual([])
  })
})
