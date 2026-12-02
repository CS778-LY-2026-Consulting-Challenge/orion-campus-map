import { describe, expect, it } from 'vitest'
import type { BuildingData, Room, Shape } from '../../shared/types'
import { makeFrame, tileCentre, type XY } from './frame'
import { SLAB, STOREY, buildScene, edgeQuads, roomAt, roomLabel } from './scene'
import { BASE, GHOST, floorForKey, floorPoses, floorUnder, type Projector } from './stack'

// A made-up 40 m by 20 m building near Auckland, not University data.
const LNG = 174.77
const LAT = -36.85
const PER_LNG = 111_320 * Math.cos((LAT * Math.PI) / 180)
const at = (x: number, y: number): [number, number] => [LNG + x / PER_LNG, LAT + y / 111_320]
const rect = (x: number, y: number, w: number, h: number): Shape => [[[at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h), at(x, y)]]]

const room = (id: string, floorId: string, shape: Shape | null, point: [number, number], extra: Partial<Room> = {}): Room => ({
  id, floorId, code: id.split('/')[1], name: 'Room', kind: 'teaching', shape, point, details: null, ...extra,
})

const data: BuildingData = {
  building: { id: '900', code: '900', name: 'Test Hall', shape: rect(0, 0, 40, 20), entranceFloorId: '900-1' },
  // Listed out of order: the view stacks by `order`.
  floors: [
    { id: '900-2', buildingId: '900', name: '2', order: 1, shape: rect(0, 0, 40, 20) },
    { id: '900-1', buildingId: '900', name: '1', order: 0, shape: rect(0, 0, 40, 20) },
  ],
  rooms: [
    room('900-1/900-101', '900-1', rect(0, 0, 20, 20), at(10, 10)),
    room('900-1/900-102', '900-1', rect(5, 5, 4, 4), at(7, 7)),
    room('900-2/900-201', '900-2', rect(0, 0, 40, 20), at(20, 10)),
    room('900-2/900-202', '900-2', null, at(30, 5), { kind: 'lift', code: '900-202' }),
  ],
}

describe('makeFrame', () => {
  const frame = makeFrame(data.building.shape)

  it('puts the plan origin at the centre of the building, in metres', () => {
    expect(frame.bounds.minX).toBeCloseTo(-20, 1)
    expect(frame.bounds.maxX).toBeCloseTo(20, 1)
    expect(frame.bounds.minY).toBeCloseTo(-10, 1)
    expect(frame.bounds.maxY).toBeCloseTo(10, 1)
    const [x, y] = frame.toLocal(at(30, 5))
    expect(x).toBeCloseTo(10, 1)
    expect(y).toBeCloseTo(-5, 1)
  })

  it('draws the building at the centre of its zoom-16 tile and maps back to the plan', () => {
    const centre = tileCentre(at(20, 10), 16)
    const [lng, lat] = frame.toMap([0, 0])
    expect(lng).toBeCloseTo(centre[0], 9)
    expect(lat).toBeCloseTo(centre[1], 9)
    const [x, y] = frame.fromMap(frame.toMap([12.5, -3]))
    expect(x).toBeCloseTo(12.5, 6)
    expect(y).toBeCloseTo(-3, 6)
  })
})

describe('tileCentre', () => {
  it('finds the centre of the tile holding a point', () => {
    // At zoom 1 the south-east tile spans longitude 0 to 180 and latitude 0 to about -85.
    const [lng, lat] = tileCentre([100, -10], 1)
    expect(lng).toBeCloseTo(90, 6)
    expect(lat).toBeCloseTo(-66.513, 2)
  })
})

describe('buildScene', () => {
  const frame = makeFrame(data.building.shape)
  const scene = buildScene(data, frame)

  it('numbers floors from the bottom by their order', () => {
    expect(scene.rooms.find((r) => r.id === '900-1/900-101')?.f).toBe(0)
    expect(scene.rooms.find((r) => r.id === '900-2/900-201')?.f).toBe(1)
    expect(scene.slabs.features.map((f) => f.properties?.f)).toEqual([0, 1])
  })

  it('draws a room with only a point as a small square so it can be seen and picked', () => {
    const lift = scene.rooms.find((r) => r.id === '900-2/900-202')
    expect(lift?.polygons).toHaveLength(1)
    expect(lift?.area).toBeCloseTo(1.6 * 1.6, 3)
    expect(scene.tiles.features.filter((f) => f.properties?.rid === '900-2/900-202')).toHaveLength(1)
  })

  it('fails loudly for a room on a floor the building does not have', () => {
    const stray = { ...data, rooms: [room('900-9/900-901', '900-9', rect(0, 0, 4, 4), at(2, 2))] }
    expect(() => buildScene(stray, frame)).toThrow('Room 900-9/900-901 is on floor 900-9, which is not in the building data')
  })

  it('gives every room a floor tile and walls tagged with its ID', () => {
    for (const r of data.rooms) {
      expect(scene.tiles.features.some((f) => f.properties?.rid === r.id)).toBe(true)
      expect(scene.walls.features.some((f) => f.properties?.rid === r.id)).toBe(true)
    }
    for (const f of scene.walls.features) expect(f.properties?.b).toBeGreaterThanOrEqual(SLAB)
  })
})

describe('roomLabel', () => {
  it('shows the room code, with a short word for toilets, lifts and stairs', () => {
    expect(roomLabel(data.rooms[0])).toBe('900-101')
    expect(roomLabel({ ...data.rooms[0], kind: 'toilet' })).toBe('900-101 · WC')
    expect(roomLabel({ ...data.rooms[0], kind: 'lift' })).toBe('900-101 · Lift')
    expect(roomLabel({ ...data.rooms[0], kind: 'stairs', code: null })).toBe('Stairs')
    expect(roomLabel({ ...data.rooms[0], code: null })).toBeNull()
  })
})

describe('roomAt', () => {
  const frame = makeFrame(data.building.shape)
  const { rooms } = buildScene(data, frame)
  const plan = (x: number, y: number) => frame.toLocal(at(x, y))

  it('picks the smallest room under the point, on that floor only', () => {
    expect(roomAt(rooms, 0, plan(7, 7))?.id).toBe('900-1/900-102')
    expect(roomAt(rooms, 0, plan(15, 15))?.id).toBe('900-1/900-101')
    expect(roomAt(rooms, 0, plan(30, 10))).toBeNull()
    expect(roomAt(rooms, 1, plan(30, 10))?.id).toBe('900-2/900-201')
  })
})

describe('edgeQuads', () => {
  it('makes one closed strip per edge, the given thickness wide', () => {
    const quads = edgeQuads([[0, 0], [10, 0], [10, 5], [0, 0]], 0.2)
    expect(quads).toHaveLength(3)
    const [a, , , d, e] = quads[0]
    expect(e).toEqual(a)
    expect(Math.hypot(a[0] - d[0], a[1] - d[1])).toBeCloseTo(0.2, 6)
  })
})

describe('floorPoses', () => {
  it('keeps the floors together when no floor is in focus', () => {
    expect(floorPoses(3, null, false, false)).toEqual([
      { o: BASE, a: 1 }, { o: BASE + STOREY, a: 1 }, { o: BASE + 2 * STOREY, a: 1 },
    ])
  })

  it('parts the floors around a previewed floor and fades the others', () => {
    const poses = floorPoses(3, 1, false, false)
    expect(poses[1].a).toBe(1)
    expect(poses[0].a).toBe(GHOST)
    expect(poses[1].o - poses[0].o).toBeGreaterThan(STOREY)
    expect(poses[2].o - poses[1].o).toBeGreaterThan(STOREY)
  })

  it('moves the other floors far away inside a floor, and hides them on the flat plan', () => {
    const preview = floorPoses(3, 1, false, false)
    const inside = floorPoses(3, 1, true, false)
    expect(inside[2].o - inside[1].o).toBeGreaterThan(preview[2].o - preview[1].o)
    expect(floorPoses(3, 1, true, true).map((p) => p.a)).toEqual([0, 1, 0])
  })
})

describe('floorUnder', () => {
  // A side-on test camera: screen x follows the plan's x, and screen y goes up 10 px a metre.
  const project: Projector = ([x]: XY, alt) => ({ x: 100 + x * 10, y: 2000 - alt * 10 })
  const bounds = { minX: -20, minY: -10, maxX: 20, maxY: 10 }
  const middleOf = (f: number) => ({ x: 100, y: 2000 - (BASE + f * STOREY + STOREY / 2) * 10 })

  it('finds the floor under the pointer in the whole building', () => {
    expect(floorUnder(project, middleOf(0), bounds, 3, null)).toBe(0)
    expect(floorUnder(project, middleOf(2), bounds, 3, null)).toBe(2)
  })

  it('finds nothing beside, above or below the building', () => {
    expect(floorUnder(project, { x: 100 + 40 * 10, y: middleOf(1).y }, bounds, 3, null)).toBeNull()
    expect(floorUnder(project, { x: 100, y: middleOf(2).y - 200 }, bounds, 3, null)).toBeNull()
    expect(floorUnder(project, { x: 100, y: middleOf(0).y + 200 }, bounds, 3, null)).toBeNull()
  })
})

describe('floorForKey', () => {
  it('steps up and down with the arrow keys and stops at the ends', () => {
    expect(floorForKey('ArrowUp', 1, 3)).toBe(2)
    expect(floorForKey('ArrowUp', 2, 3)).toBe(2)
    expect(floorForKey('ArrowDown', 0, 3)).toBe(0)
    expect(floorForKey('ArrowUp', null, 3)).toBe(0)
    expect(floorForKey('ArrowDown', null, 3)).toBe(2)
    expect(floorForKey('a', 1, 3)).toBeNull()
  })
})
