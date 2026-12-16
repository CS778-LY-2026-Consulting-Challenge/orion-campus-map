import { describe, expect, it } from 'vitest'
import type { XY } from './frame'
import { pickAt } from './pick'
import type { RoomPlan } from './scene'

const square = (x0: number, y0: number, size: number): XY[][] => [[[x0, y0], [x0 + size, y0], [x0 + size, y0 + size], [x0, y0 + size], [x0, y0]]]
const room = (id: string, f: number, polygon: XY[][]): RoomPlan =>
  ({ id, f, hasGeometry: true, polygons: [polygon], point: polygon[0][0], area: 1, label: null, name: null, code: null, kind: 'teaching', toiletType: null, category: null })

// Two floors, each a 20 m square, with one 5 m room in a corner of floor 0.
const scene = {
  outlines: [[square(0, 0, 20)], [square(0, 0, 20)]],
  rooms: [room('f0/R1', 0, square(0, 0, 5))],
}

describe('pickAt', () => {
  it('picks the room under the point', () => {
    expect(pickAt(scene, 0, [2, 2])).toEqual({ roomId: 'f0/R1' })
  })

  it('picks open floor outside any room, with no room', () => {
    expect(pickAt(scene, 0, [12, 12])).toEqual({ roomId: null })
  })

  it('picks nothing off the floor', () => {
    expect(pickAt(scene, 0, [30, 30])).toBeNull()
  })

  it('only finds rooms on the floor in view', () => {
    expect(pickAt(scene, 1, [2, 2])).toEqual({ roomId: null })
  })
})
