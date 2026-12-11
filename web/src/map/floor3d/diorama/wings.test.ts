import { describe, expect, it } from 'vitest'
import type { XY } from '../frame'
import { gableEnds, levelsOf } from './wings'

const rect = (w: number, h: number): XY[][][] => [[[[0, 0], [w, 0], [w, h], [0, h], [0, 0]]]]

describe('levelsOf', () => {
  it('finds the attic under the roofs and the tower above it', () => {
    const floors = [rect(40, 30), rect(40, 30), rect(38, 30), rect(14, 14), rect(7, 7)]
    expect(levelsOf(floors)).toEqual(['main', 'main', 'attic', 'base', 'shaft'])
  })
})

describe('gableEnds', () => {
  // Two wings, 10 m wide, either side of a hall.
  const h: XY[] = [[0, 0], [40, 0], [40, 10], [30, 10], [30, 20], [40, 20], [40, 30], [0, 30], [0, 20], [10, 20], [10, 10], [0, 10], [0, 0]]

  it('finds both ends of each wing, and the side each faces', () => {
    const ends = gableEnds(h).map(({ middle, out }) => [...middle, ...out].map((n) => Math.round(n) + 0))
    expect(ends).toHaveLength(4)
    expect(ends).toContainEqual([40, 5, 1, 0])
    expect(ends).toContainEqual([40, 25, 1, 0])
    expect(ends).toContainEqual([0, 25, -1, 0])
    expect(ends).toContainEqual([0, 5, -1, 0])
  })

  it('finds them whichever way the outline is drawn', () => {
    expect(gableEnds([...h].reverse())).toHaveLength(4)
  })

  it('looks past the extra points along a straight wall', () => {
    const extra: XY[] = [...h.slice(0, 2), [40, 3], [40, 6], ...h.slice(2)]
    expect(gableEnds(extra)).toHaveLength(4)
  })

  it('leaves out walls too long or too short to be a wing', () => {
    expect(gableEnds(rect(60, 30)[0][0])).toEqual([])
    expect(gableEnds(rect(60, 4)[0][0])).toEqual([])
  })
})
