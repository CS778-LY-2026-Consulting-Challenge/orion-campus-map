import { describe, expect, it } from 'vitest'
import type { XY } from './frame'
import { alongRoom, planWalls, wallOutline, type Raster, type Segment, type Wall } from './planWalls'

// Made-up floor-plan pictures: white paper, with walls drawn in the plan's dark grey.
// One pixel is 5 cm, so a point in metres is at (x / 0.05, y / 0.05).
const PX = 0.05
const toPixel = ([x, y]: XY): XY => [x / PX, y / PX]

function paper(widthM: number, heightM: number): Raster & { data: Uint8ClampedArray; draw: (a: XY, b: XY) => void } {
  const width = Math.round(widthM / PX)
  const height = Math.round(heightM / PX)
  const data = new Uint8ClampedArray(width * height * 4).fill(255)
  const draw = ([ax, ay]: XY, [bx, by]: XY) => {
    const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / PX)
    for (let i = 0; i <= steps; i++) {
      const x = Math.round((ax + ((bx - ax) * i) / steps) / PX)
      const y = Math.round((ay + ((by - ay) * i) / steps) / PX)
      const at = (y * width + x) * 4
      data.set([102, 102, 102, 255], at)
    }
  }
  return { width, height, data, draw }
}

const square = (x: number, y: number, s: number): XY[][] => [[[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]]]
const length = (segments: (Segment | Wall)[]) => segments.map((s) => ('line' in s ? s.line : s)).reduce((sum, [a, b]) => sum + Math.hypot(b[0] - a[0], b[1] - a[1]), 0)
const fill = (plan: ReturnType<typeof paper>, x0: number, y0: number, x1: number, y1: number) => {
  for (let x = x0; x <= x1; x += PX) for (let y = y0; y <= y1; y += PX) plan.data.set([154, 154, 154, 255], (Math.round(y / PX) * plan.width + Math.round(x / PX)) * 4)
}
/** How far across x a wall reaches, from its outline. */
const xs = (wall: Wall) => { const x = wallOutline(wall, 0).map((p) => p[0]); return [Math.min(...x), Math.max(...x)] }

describe('planWalls', () => {
  it('stands a wall wherever the plan draws one along a room edge', () => {
    const plan = paper(8, 8)
    for (const [a, b] of [[[2, 2], [6, 2]], [[6, 2], [6, 6]], [[6, 6], [2, 6]], [[2, 6], [2, 2]]] as Segment[]) plan.draw(a, b)

    const walls = planWalls([[square(2, 2, 4)]], plan, toPixel)

    expect(length(walls.walls)).toBeCloseTo(16, 0)
    expect(walls.doors).toEqual([])
    expect(walls.coverage).toBeGreaterThan(0.95)
  })

  it('leaves a door where the plan leaves a gap in the wall', () => {
    const plan = paper(8, 8)
    plan.draw([2, 2], [3.5, 2])
    plan.draw([4.5, 2], [6, 2])
    for (const [a, b] of [[[6, 2], [6, 6]], [[6, 6], [2, 6]], [[2, 6], [2, 2]]] as Segment[]) plan.draw(a, b)

    const walls = planWalls([[square(2, 2, 4)]], plan, toPixel)

    expect(walls.doors).toHaveLength(1)
    const [[ax, ay], [bx, by]] = walls.doors[0]
    expect(Math.hypot(bx - ax, by - ay)).toBeCloseTo(1, 0)
    expect((ax + bx) / 2).toBeCloseTo(4, 0)
    expect(ay).toBeCloseTo(2, 5)
    expect(length(walls.walls)).toBeCloseTo(15, 0)
  })

  it('stands no wall and no door along an edge the plan leaves open', () => {
    const plan = paper(8, 8)
    for (const [a, b] of [[[6, 2], [6, 6]], [[6, 6], [2, 6]], [[2, 6], [2, 2]]] as Segment[]) plan.draw(a, b)

    const walls = planWalls([[square(2, 2, 4)]], plan, toPixel)

    expect(length(walls.walls)).toBeCloseTo(12, 0)
    expect(walls.doors).toEqual([])
    expect(walls.coverage).toBeCloseTo(0.75, 1)
  })

  it('stands the wall two rooms share once', () => {
    const plan = paper(12, 8)
    for (const [a, b] of [[[2, 2], [10, 2]], [[10, 2], [10, 6]], [[10, 6], [2, 6]], [[2, 6], [2, 2]], [[6, 2], [6, 6]]] as Segment[]) plan.draw(a, b)

    const walls = planWalls([[square(2, 2, 4)], [square(6, 2, 4)]], plan, toPixel)

    expect(length(walls.walls)).toBeCloseTo(28, 0)
  })

  it('closes a break of a pixel or two, where the drawing is soft', () => {
    const plan = paper(8, 8)
    plan.draw([2, 2], [3.95, 2])
    plan.draw([4.05, 2], [6, 2])

    const walls = planWalls([[square(2, 2, 4)]], plan, toPixel)

    expect(walls.doors).toEqual([])
    expect(length(walls.walls)).toBeCloseTo(4, 0)
  })

  it('stands no wall along a dashed line, such as glass or a balustrade', () => {
    const plan = paper(8, 8)
    for (let x = 2; x < 6; x += 0.8) plan.draw([x, 2], [x + 0.4, 2])

    const walls = planWalls([[square(2, 2, 4)]], plan, toPixel)

    expect(walls.walls).toEqual([])
    expect(walls.doors).toEqual([])
  })

  it('stands a narrow space the plan fills grey as solid wall, with no walls round it', () => {
    // A thick wall: the data has it as a 0.6 m wide room, the plan fills it grey inside a dark outline.
    const plan = paper(8, 8)
    fill(plan, 2, 2, 6, 2.6)
    for (const [a, b] of [[[2, 2], [6, 2]], [[6, 2], [6, 2.6]], [[6, 2.6], [2, 2.6]], [[2, 2.6], [2, 2]]] as Segment[]) plan.draw(a, b)
    const wall: XY[][] = [[[2, 2], [6, 2], [6, 2.6], [2, 2.6], [2, 2]]]

    const walls = planWalls([[wall]], plan, toPixel)

    expect(walls.solid).toEqual([[wall]])
    expect(walls.walls).toEqual([])
  })

  it('keeps a wide space the plan fills grey as a room', () => {
    const plan = paper(8, 8)
    fill(plan, 2, 2, 6, 6)
    for (const [a, b] of [[[2, 2], [6, 2]], [[6, 2], [6, 6]], [[6, 6], [2, 6]], [[2, 6], [2, 2]]] as Segment[]) plan.draw(a, b)

    const walls = planWalls([[square(2, 2, 4)]], plan, toPixel)

    expect(walls.solid).toEqual([])
    expect(length(walls.walls)).toBeCloseTo(16, 0)
    // The grey beyond the lines is a filled area, not a thick wall: the walls stay thin.
    for (const w of walls.walls) expect(w.across[1] - w.across[0]).toBeLessThan(0.4)
  })

  it('stands a thick wall as thick as the plan draws it, filling the gap between two rooms', () => {
    // A 0.6 m wall the data leaves out: the rooms stop at its faces, the plan fills it grey.
    const plan = paper(14, 8)
    fill(plan, 6, 2, 6.6, 6)
    for (const [a, b] of [[[2, 2], [6, 2]], [[6, 2], [6, 6]], [[6, 6], [2, 6]], [[2, 6], [2, 2]], [[6.6, 2], [10.6, 2]], [[10.6, 2], [10.6, 6]], [[10.6, 6], [6.6, 6]], [[6.6, 6], [6.6, 2]]] as Segment[]) plan.draw(a, b)

    const walls = planWalls([[square(2, 2, 4)], [square(6.6, 2, 4)]], plan, toPixel)

    const between = walls.walls.filter((w) => w.line[0][0] > 5.9 && w.line[0][0] < 6.7 && w.line[1][0] > 5.9 && w.line[1][0] < 6.7)
    const [from, to] = [Math.min(...between.map((w) => xs(w)[0])), Math.max(...between.map((w) => xs(w)[1]))]
    expect(from).toBeLessThan(6.05)
    expect(to).toBeGreaterThan(6.55)
  })

  it('keeps a wall drawn as one line thin', () => {
    const plan = paper(8, 8)
    for (const [a, b] of [[[2, 2], [6, 2]], [[6, 2], [6, 6]], [[6, 6], [2, 6]], [[2, 6], [2, 2]]] as Segment[]) plan.draw(a, b)

    const walls = planWalls([[square(2, 2, 4)]], plan, toPixel)

    for (const w of walls.walls) expect(w.across[1] - w.across[0]).toBeLessThan(0.2)
  })

  it('stands only a space that may be solid as solid wall, not a lift or plant room the plan shades', () => {
    const plan = paper(8, 8)
    fill(plan, 2, 2, 5, 5)
    for (const [a, b] of [[[2, 2], [5, 2]], [[5, 2], [5, 5]], [[5, 5], [2, 5]], [[2, 5], [2, 2]]] as Segment[]) plan.draw(a, b)

    expect(planWalls([[square(2, 2, 3)]], plan, toPixel, () => false).solid).toEqual([])
    expect(planWalls([[[[[2, 2], [5, 2], [5, 2.6], [2, 2.6], [2, 2]]]]], plan, toPixel, () => false).solid).toEqual([])
  })

  it('finds a door only beside a wall on its own stretch of edge', () => {
    // Room A's edge runs 0–6.2 m. Room B, read first, owns 2–5 m of it. A has wall 0–2 m and nothing 5–6.2 m.
    const plan = paper(10, 8)
    plan.draw([0.2, 4], [2, 4])
    plan.draw([2, 4], [5, 4])
    const a: XY[][] = [[[0.2, 4], [6.4, 4], [6.4, 7], [0.2, 7], [0.2, 4]]]
    const b: XY[][] = [[[2, 1], [5, 1], [5, 4], [2, 4], [2, 1]]]

    const walls = planWalls([[b], [a]], plan, toPixel)

    expect(walls.doors.filter(([p, q]) => (p[0] + q[0]) / 2 > 5)).toEqual([])
  })

  it('reads only the plan\'s dark grey lines as walls, not coloured or grey room fills', () => {
    const plan = paper(8, 8)
    for (let i = 0; i < plan.data.length; i += 4) plan.data.set([125, 153, 153, 255], i)

    const walls = planWalls([[square(2, 2, 4)]], plan, toPixel)

    expect(walls.walls).toEqual([])
    expect(walls.coverage).toBe(0)
  })
})

describe('alongRoom', () => {
  const room: XY[][][] = [[[[4, 0], [8, 0], [8, 4], [4, 4], [4, 0]]]]

  it('keeps the part of a longer wall that runs along the room', () => {
    const wall: Wall = { line: [[0, 0], [10, 0]], across: [-0.1, 0.3] }

    const [part] = alongRoom(wall, room)

    expect(part.line[0][0]).toBeCloseTo(4)
    expect(part.line[1][0]).toBeCloseTo(8)
    expect(part.line[0][1]).toBeCloseTo(0)
  })

  it('keeps a wall drawn the other way round on the same side', () => {
    const wall: Wall = { line: [[10, 0], [0, 0]], across: [-0.1, 0.3] }

    const [part] = alongRoom(wall, room)

    const xs = wallOutline(part, 0).map((p) => p[1])
    expect(Math.min(...xs)).toBeCloseTo(-0.3)
    expect(Math.max(...xs)).toBeCloseTo(0.1)
  })

  it('leaves out a wall that does not touch the room', () => {
    expect(alongRoom({ line: [[0, 1], [10, 1]], across: [0, 0] }, room)).toEqual([])
    expect(alongRoom({ line: [[0, 0], [3, 0]], across: [0, 0] }, room)).toEqual([])
  })
})
