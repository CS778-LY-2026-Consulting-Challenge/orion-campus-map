import { describe, expect, it } from 'vitest'
import type { XY } from '../frame'
import { buildingBox, centreOf, groundOutline, islandBox, mainAngle, turn } from './layout'

/** A closed rectangle `w` by `h` centred on `c`, turned by `a`. */
const rect = (w: number, h: number, a: number, c: XY = [0, 0]): XY[][][] => {
  const corners: XY[] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]
  const ring = corners.map((p) => turn(p, a)).map(([x, y]): XY => [x + c[0], y + c[1]])
  return [[[...ring, ring[0]]]]
}

const deg = Math.PI / 180

describe('mainAngle', () => {
  it('finds the turn of a rectangular building', () => {
    expect(mainAngle(rect(60, 30, 28 * deg))).toBeCloseTo(28 * deg)
    expect(mainAngle(rect(60, 30, -12 * deg))).toBeCloseTo(-12 * deg)
  })

  it('stays within 45 degrees of east, as a quarter turn looks the same', () => {
    expect(mainAngle(rect(60, 30, 70 * deg))).toBeCloseTo(-20 * deg)
  })

  it('lets the long walls of an L-shaped building outweigh the short ones', () => {
    const l: XY[] = [[0, 0], [80, 0], [80, 20], [20, 20], [20, 50], [0, 50], [0, 0]]
    const a = 15 * deg
    expect(mainAngle([[l.map((p) => turn(p, a))]])).toBeCloseTo(a)
  })
})

describe('buildingBox and islandBox', () => {
  it('fits the building in its own direction', () => {
    const box = buildingBox(rect(60, 30, 28 * deg, [5, -3]))
    expect(box.angle).toBeCloseTo(28 * deg)
    expect(box.hx).toBeCloseTo(30)
    expect(box.hy).toBeCloseTo(15)
    const [x, y] = centreOf(box)
    expect(x).toBeCloseTo(5)
    expect(y).toBeCloseTo(-3)
  })

  it('leaves a margin on every side and more in front, on the path side', () => {
    const building = buildingBox(rect(60, 30, 0))
    const island = islandBox(building, 18, 9)
    expect(island.hx).toBeCloseTo(48)
    expect(island.cy - island.hy).toBeCloseTo(-15 - 18 - 9)
    expect(island.cy + island.hy).toBeCloseTo(15 + 18)
  })
})

describe('groundOutline', () => {
  const square = (s: number): XY[][][] => [[[[0, 0], [s, 0], [s, s], [0, s], [0, 0]]]]

  it('is the lowest floor', () => {
    expect(groundOutline({ outlines: [square(20), square(21), square(10)], ground: 0 })).toEqual(square(20))
  })

  it('passes over a much smaller bottom floor, so the island fits the building above it', () => {
    expect(groundOutline({ outlines: [square(8), square(30), square(28)], ground: 0 })).toEqual(square(30))
  })

  it('leaves out the basements, however big', () => {
    expect(groundOutline({ outlines: [square(90), square(20), square(18)], ground: 1 })).toEqual(square(20))
  })
})
