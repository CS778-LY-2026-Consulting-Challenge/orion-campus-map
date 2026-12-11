import { describe, expect, it } from 'vitest'
import type { XY } from '../frame'
import { hipRoof, roofHeight, toEdge } from './roof'

const rect = (x0: number, y0: number, x1: number, y1: number): XY[][] => [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]]
const PITCH = { eave: 1, pitch: 0.5, run: 8 }

/** The roof's corners, as [x, y, z]. */
function corners(geo: ReturnType<typeof hipRoof>) {
  const p = geo!.getAttribute('position')
  return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)])
}

describe('toEdge', () => {
  it('is how far a point is inside an outline, and negative outside it', () => {
    expect(toEdge([5, 2], [rect(0, 0, 10, 10)])).toBeCloseTo(2)
    expect(toEdge([5, -3], [rect(0, 0, 10, 10)])).toBeCloseTo(-3)
  })
})

describe('hipRoof', () => {
  it('rises from eaves past the walls to a ridge along the middle', () => {
    const points = corners(hipRoof([rect(0, 0, 20, 10)], PITCH, 0))
    expect(Math.min(...points.map((p) => p[0]))).toBeCloseTo(-1, 1)
    expect(Math.max(...points.map((p) => p[1]))).toBeCloseTo(11, 1)
    expect(Math.min(...points.map((p) => p[2]))).toBeCloseTo(0, 5)
    // The ridge is 5 m from both long walls and the eave adds 1 m.
    expect(Math.max(...points.map((p) => p[2]))).toBeCloseTo(3, 0)
    expect(roofHeight([10, 5], [rect(0, 0, 20, 10)], PITCH)).toBeCloseTo(3)
  })

  it('stays flat on top once it has risen for its full run', () => {
    const points = corners(hipRoof([rect(0, 0, 60, 60)], PITCH, 0))
    expect(Math.max(...points.map((p) => p[2]))).toBeCloseTo(4)
  })

  it('covers only the part of a floor that the floor above leaves bare', () => {
    const points = corners(hipRoof([rect(0, 0, 40, 20)], PITCH, 0, [rect(0, 0, 20, 20)]))
    expect(Math.min(...points.map((p) => p[0]))).toBeGreaterThan(20)
  })

  it('is nothing where the floor above covers the whole floor', () => {
    expect(hipRoof([rect(0, 0, 20, 10)], PITCH, 0, [rect(0, 0, 20, 10)])).toBeNull()
  })

  it('turns with the building', () => {
    const square = corners(hipRoof([rect(0, 0, 20, 10)], PITCH, 0.6))
    expect(Math.max(...square.map((p) => p[2]))).toBeCloseTo(3, 0)
    expect(square.every((p) => p.every(Number.isFinite))).toBe(true)
  })
})
