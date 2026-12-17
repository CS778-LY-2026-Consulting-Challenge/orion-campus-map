import { describe, expect, it } from 'vitest'
import type { RoomKind } from '../../../shared/types'
import type { XY } from '../frame'
import { inPolygon, type RoomPlan } from '../scene'
import { furnishRoom } from './furniture'

const rect = (w: number, h: number): XY[][] => [[[0, 0], [w, 0], [w, h], [0, h], [0, 0]]]
const room = (kind: RoomKind, w: number, h: number, name: string | null = null): RoomPlan =>
  ({ id: 'r', f: 0, hasGeometry: true, polygons: [rect(w, h)], point: [w / 2, h / 2], area: w * h, label: null, name, code: 'R', kind, toiletType: null, category: null })

describe('furnishRoom', () => {
  it('fills a study room with tables, all inside the room', () => {
    const r = room('study', 12, 8)
    const parts = furnishRoom(r)
    expect(parts.length).toBeGreaterThan(20)
    for (const p of parts) expect(inPolygon([p.x, p.y], r.polygons[0])).toBe(true)
  })

  it('furnishes a room by its name when the kind says less', () => {
    const asService = furnishRoom(room('service', 20, 15))
    const asStudy = furnishRoom(room('service', 20, 15, 'Study area'))
    expect(asStudy.length).toBeGreaterThan(asService.length)
  })

  it('puts a car in a lift, and nothing in a stairwell or a room too small for its furniture', () => {
    expect(furnishRoom(room('lift', 2, 2))).toHaveLength(2)
    // No modelled steps: the data has no flight, so steps would show a direction and shape that may be wrong. The stairs marker shows the stairwell.
    expect(furnishRoom(room('stairs', 3, 6))).toEqual([])
    expect(furnishRoom(room('lab', 1, 1))).toEqual([])
  })

  it('keeps the space in front of each door clear', () => {
    const r = room('study', 12, 8)
    // A door in the wall right next to the furniture nearest that wall.
    const nearest = furnishRoom(r).reduce((a, b) => (b.y < a.y ? b : a))
    const door: XY = [nearest.x, 0]
    expect(Math.hypot(nearest.x - door[0], nearest.y - door[1])).toBeLessThan(1.5)

    const parts = furnishRoom(r, [door])
    expect(parts.length).toBeGreaterThan(0)
    // Measured from each piece's nearest side, not its middle: a long table must not reach in.
    for (const p of parts) expect(Math.hypot(p.x - door[0], p.y - door[1]) - Math.max(p.sx, p.sy) / 2).toBeGreaterThanOrEqual(1.5)
  })

  it('keeps a long piece clear of a door even when its middle is far enough away', () => {
    const r = room('lab', 12, 8)
    const table = furnishRoom(r).reduce((a, b) => (Math.max(b.sx, b.sy) > Math.max(a.sx, a.sy) ? b : a))
    // A door a metre past the end of the table's long side: its middle is further than 1.5 m away.
    const reach = Math.max(table.sx, table.sy) / 2 + 1
    const [ux, uy] = table.sx >= table.sy ? [Math.cos(table.rot), Math.sin(table.rot)] : [-Math.sin(table.rot), Math.cos(table.rot)]
    const door: XY = [table.x + ux * reach, table.y + uy * reach]
    expect(reach).toBeGreaterThan(1.5)

    for (const p of furnishRoom(r, [door])) expect(Math.hypot(p.x - door[0], p.y - door[1]) - Math.max(p.sx, p.sy) / 2).toBeGreaterThanOrEqual(1.5)
  })

  it('gives the same furniture every time', () => {
    expect(furnishRoom(room('food', 10, 10))).toEqual(furnishRoom(room('food', 10, 10)))
  })
})
