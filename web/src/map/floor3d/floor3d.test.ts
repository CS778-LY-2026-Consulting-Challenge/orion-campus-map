import { describe, expect, it } from 'vitest'
import type { BuildingData, Room, Shape } from '../../shared/types'
import { makeFrame, tileCentre, type XY } from './frame'
import { SLAB, STOREY, band, buildScene, roomAt, roomLabel } from './scene'
import { BASE, GHOST, floorForKey, floorPoses, floorUnder } from './stack'
import { placed } from '../../test/placed'

// A made-up 40 m by 20 m building near Auckland, not University data.
const LNG = 174.77
const LAT = -36.85
const PER_LNG = 111_320 * Math.cos((LAT * Math.PI) / 180)
const at = (x: number, y: number): [number, number] => [LNG + x / PER_LNG, LAT + y / 111_320]
const rect = (x: number, y: number, w: number, h: number): Shape => [[[at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h), at(x, y)]]]

const room = (id: string, floorId: string, shape: Shape | null, point: [number, number], extra: Partial<Room> = {}): Room => ({
  id, floorId, code: id.split('/')[1], name: 'Room', kind: 'teaching', toiletType: null, ...placed('teaching'), shape, point, details: null, ...extra,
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
    room('900-2/900-202', '900-2', null, at(30, 5), { kind: 'lift', toiletType: null, ...placed('lift'), code: '900-202' }),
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
  const part = (name: string) => scene.features.features.filter((f) => f.properties?.part === name)

  it('numbers floors from the bottom by their order', () => {
    expect(scene.rooms.find((r) => r.id === '900-1/900-101')?.f).toBe(0)
    expect(scene.rooms.find((r) => r.id === '900-2/900-201')?.f).toBe(1)
    expect(part('slab').map((f) => f.properties?.f)).toEqual([0, 1])
  })

  it('finds the lowest floor above the ground, passing over the basements', () => {
    expect(scene.ground).toBe(0)
    const named = (...names: string[]) => buildScene({ ...data, rooms: [], floors: names.map((name, order) => ({ id: name, buildingId: '900', name, order, shape: rect(0, 0, 40, 20) })) }, frame).ground
    expect(named('SB', 'B', 'G', '1')).toBe(2)
    expect(named('P1', 'P2', '0')).toBe(2)
    expect(named('B2', 'B1', '1')).toBe(2)
    expect(named('-2', 'B', 'G')).toBe(2)
    expect(named('G', '1', '1M')).toBe(0)
  })

  it('draws a room with only a point as a small square so it can be seen and picked', () => {
    const lift = scene.rooms.find((r) => r.id === '900-2/900-202')
    expect(lift?.polygons).toHaveLength(1)
    expect(lift?.area).toBeCloseTo(1.6 * 1.6, 3)
    expect(part('tile').filter((f) => f.properties?.rid === '900-2/900-202')).toHaveLength(1)
  })

  it('fails loudly for a room on a floor the building does not have', () => {
    const stray = { ...data, rooms: [room('900-9/900-901', '900-9', rect(0, 0, 4, 4), at(2, 2))] }
    expect(() => buildScene(stray, frame)).toThrow('Room 900-9/900-901 is on floor 900-9, which is not in the building data')
  })

  it('gives every room a floor tile and walls tagged with its ID', () => {
    for (const r of data.rooms) {
      expect(part('tile').some((f) => f.properties?.rid === r.id)).toBe(true)
      expect(part('wall').some((f) => f.properties?.rid === r.id)).toBe(true)
    }
    for (const f of part('wall')) expect(f.properties?.b).toBeGreaterThanOrEqual(SLAB)
  })

  it('draws each room outline as one wall and one wall top, not one block per edge', () => {
    // Room 900-101 is one rectangle: four edges, two shapes.
    expect(part('wall').filter((f) => f.properties?.rid === '900-1/900-101')).toHaveLength(2)
  })

  it('puts every part in one of the floor layers', () => {
    const layers = new Set(scene.features.features.map((f) => f.properties?.layer))
    expect([...layers].sort()).toEqual(['edge', 'facade', 'solid'])
  })
})

describe('roomLabel', () => {
  it('shows the room code, with a short word for toilets, lifts and stairs', () => {
    expect(roomLabel(data.rooms[0])).toBe('900-101')
    expect(roomLabel({ ...data.rooms[0], kind: 'toilet', toiletType: null, ...placed('toilet') })).toBe('900-101 · WC')
    expect(roomLabel({ ...data.rooms[0], kind: 'lift', toiletType: null, ...placed('lift') })).toBe('900-101 · Lift')
    expect(roomLabel({ ...data.rooms[0], kind: 'stairs', toiletType: null, ...placed('stairs'), code: null })).toBe('Stairs')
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

describe('band', () => {
  const area = (ring: XY[]) => Math.abs(ring.slice(0, -1).reduce((sum, [x, y], k) => sum + x * ring[k + 1][1] - ring[k + 1][0] * y, 0)) / 2
  const winding = (ring: XY[]) => Math.sign(ring.slice(0, -1).reduce((sum, [x, y], k) => sum + x * ring[k + 1][1] - ring[k + 1][0] * y, 0))
  const square: XY[] = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]

  it('makes a closed band the given width around a ring, as a shape with a hole', () => {
    const shape = band(square, 0.2)
    expect(shape).toHaveLength(2)
    const [outer, inner] = shape ?? []
    expect(outer.at(-1)).toEqual(outer[0])
    expect(area(outer)).toBeCloseTo(10.2 * 10.2, 6)
    expect(area(inner)).toBeCloseTo(9.8 * 9.8, 6)
    // The hole winds the other way, so the map draws it as a hole.
    expect(winding(inner)).toBe(-winding(outer))
  })

  it('works whichever way the ring winds and skips repeated points', () => {
    const reversed = [...square].reverse()
    const withRepeat: XY[] = [[0, 0], [10, 0], [10, 0.01], [10, 10], [0, 10], [0, 0]]
    expect(area(band(reversed, 0.2)?.[0] ?? [])).toBeCloseTo(10.2 * 10.2, 6)
    expect(band(withRepeat, 0.2)?.[0]).toHaveLength(5)
  })

  it('draws nothing for a ring too small to have three corners', () => {
    expect(band([[0, 0], [1, 0], [0, 0]], 0.2)).toBeNull()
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

  it('opens a tall building less, so its top floor stays in view', () => {
    const rise = (count: number) => floorPoses(count, count - 1, false, false)[count - 1].o - floorPoses(count, null, false, false)[count - 1].o
    expect(rise(17)).toBeCloseTo(rise(9))
    expect(rise(5)).toBeLessThan(rise(9))
  })

  it('moves the other floors far away inside a floor, and hides them on the flat plan', () => {
    const preview = floorPoses(3, 1, false, false)
    const inside = floorPoses(3, 1, true, false)
    expect(inside[2].o - inside[1].o).toBeGreaterThan(preview[2].o - preview[1].o)
    expect(inside[0].a).toBeLessThan(preview[0].a)
    expect(floorPoses(3, 1, true, true).map((p) => p.a)).toEqual([0, 1, 0])
  })
})

describe('floorUnder', () => {
  // An L-shaped building, 40 m by 30 m, with the same outline on every floor.
  const L: XY[] = [[0, 0], [40, 0], [40, 10], [10, 10], [10, 30], [0, 30], [0, 0]]
  const outlines: XY[][][][] = [[[L]], [[L]], [[L]]]
  // A line of sight from a camera to the south, looking north and down: higher up, it is further south.
  const sight = (x: number, yAtBase: number) => (alt: number): XY => [x, yAtBase - (alt - BASE) * 0.6]
  const middle = (f: number) => BASE + f * STOREY + STOREY / 2

  it('finds the floor whose wall the pointer is on', () => {
    // Aimed at the south wall (y = 0) halfway up each floor.
    for (const f of [0, 1, 2]) expect(floorUnder(sight(20, (middle(f) - BASE) * 0.6), outlines, 3, null)).toBe(f)
  })

  it('finds the top floor when the pointer is on the roof', () => {
    expect(floorUnder(sight(5, 20 + 3 * STOREY * 0.6), outlines, 3, null)).toBe(2)
  })

  it('finds nothing in the empty corner of the L, though it is inside the bounding box', () => {
    expect(floorUnder(() => [30, 25], outlines, 3, null)).toBeNull()
  })

  it('finds nothing beside the building, over the ground around it', () => {
    expect(floorUnder(() => [55, 5], outlines, 3, null)).toBeNull()
  })

  it('finds no basement while the floors are together and it is underground', () => {
    for (const f of [0, 1]) expect(floorUnder(sight(20, (middle(f) - BASE) * 0.6), outlines, 3, null, 1)).toBe(f === 0 ? null : 1)
    expect(floorUnder(sight(20, (middle(2) - BASE) * 0.6), outlines, 3, null, 1)).toBe(2)
  })

  it('leaves no dead gap between floors when they come apart', () => {
    // Straight down through the floor plate, anywhere in the stack, lands on a floor.
    expect(floorUnder(() => [5, 5], outlines, 3, 1)).toBe(2)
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
