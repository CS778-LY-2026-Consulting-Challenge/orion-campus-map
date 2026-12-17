// The 3D view's geometry for one building: GeoJSON for MapLibre's
// fill-extrusion layers, and each room's plan for picking and labels.
//
// Every feature carries `f` (the floor's position from the bottom), `b` and `h`
// (base and top in metres above its floor), `layer` (which of a floor's map
// layers draws it) and `part` (what it is, for colouring the selection). The
// view adds each floor's height on top, so floors can move apart without new
// data.
//
// All of it is one GeoJSON source, and each wall or band is one shape with a
// hole rather than one block per edge. MapLibre rebuilds a source's tiles every
// time the zoom crosses a whole level, so less data there means less stutter
// when zooming and switching floors (#124).
import type { Feature, FeatureCollection, Polygon } from 'geojson'
import type { BuildingData, Room, RoomKind, Shape } from '../../shared/types'
import { roomCategory, type RoomCategory } from '../../shared/roomPresentation'
import type { Frame, XY } from './frame'
import { PALETTE, ROOM_PALETTE } from './palette'

export const STOREY = 4.2
export const SLAB = 0.3
const TILE_H = 0.08
// Low walls, so the plan reads from above like the #112 design.
const WALL_H = 1.8
const WALL_T = 0.18
const WALL_TOP_H = 0.06
const EDGE_T = 0.4
/** Size of the square drawn for a room the source has only as a point (S1-AC04). */
const POINT_ROOM = 1.6

// Colours come from the design tokens (#212); see palette.ts.
export const COLOURS = {
  slab: PALETTE.slab,
  edge: PALETTE.edge,
  wall: PALETTE.wall,
  wallTop: PALETTE.wallTop,
  glass: PALETTE.glass,
  roof: PALETTE.roof,
}

export const ROOM_COLOURS: Record<RoomKind, string> = ROOM_PALETTE

/** A room's plan, for picking it under the pointer and placing its label. */
export type RoomPlan = {
  hasGeometry: boolean
  id: string
  /** The floor's position from the bottom. */
  f: number
  polygons: XY[][][]
  point: XY
  area: number
  /** The room code, with a word for toilets, lifts and stairs (`roomLabel`). */
  label: string | null
  /** The room's name, when it says more than the code (`roomName`). */
  name: string | null
  code: string | null
  kind: RoomKind
  toiletType: Room['toiletType']
  /** The room's category on the floor, when lists offer it (#303). */
  category: RoomCategory | null
}

/** The map layers each floor is drawn with: opaque parts, the outline band, and the glass skin. */
export const LAYERS = ['solid', 'edge', 'facade'] as const
export type Layer = (typeof LAYERS)[number]
export type Part = 'slab' | 'tile' | 'wall' | 'edge' | 'facade'

export type Scene = {
  features: FeatureCollection
  /** Each floor's outline, by position from the bottom. */
  outlines: XY[][][][]
  /** The lowest floor above the ground, by position from the bottom: the floors under it are basements. */
  ground: number
  rooms: RoomPlan[]
}

/** The names the University gives floors below the ground: B, B1, SB (sub-basement), P1 (parking) or -2. */
const BASEMENT = /^(S?B\d*|P\d+|-\d+)$/

type Props = { f: number; layer: Layer; part: Part; b: number; h: number; c: string; rid?: string }

export function buildScene(data: BuildingData, frame: Frame): Scene {
  const floors = [...data.floors].sort((a, b) => a.order - b.order)
  const floorPos = new Map(floors.map((fl, i) => [fl.id, i]))
  const toPlan = (shape: Shape): XY[][][] => shape.map((poly) => poly.map((ring) => ring.map(frame.toLocal)))
  const outlines = floors.map((fl) => toPlan(fl.shape))

  const rooms: RoomPlan[] = data.rooms.map((room) => {
    // The map adapter checks every room's floor; a miss here is a bug, not data to hide.
    const f = floorPos.get(room.floorId)
    if (f === undefined) throw new Error(`Room ${room.id} is on floor ${room.floorId}, which is not in the building data`)
    const point = frame.toLocal(room.point)
    const polygons = room.shape ? toPlan(room.shape) : [[square(point, POINT_ROOM)]]
    return { id: room.id, hasGeometry: room.shape !== null, f, polygons, point, area: polygonsArea(polygons), label: roomLabel(room), name: roomName(room), code: room.code, kind: room.kind, toiletType: room.toiletType, category: roomCategory(room) }
  })

  const feature = (rings: XY[][], props: Props): Feature<Polygon, Props> => ({
    type: 'Feature',
    geometry: { type: 'Polygon', coordinates: rings.map((ring) => ring.map(frame.toMap)) },
    properties: props,
  })
  const bands = (rings: XY[][], t: number, props: Props) =>
    rings.flatMap((ring) => {
      const shape = band(ring, t)
      return shape ? [feature(shape, props)] : []
    })

  return {
    features: collection([
      ...outlines.flatMap((polys, f) => polys.flatMap((rings) => [
        feature(rings, { f, layer: 'solid', part: 'slab', b: 0, h: SLAB, c: COLOURS.slab }),
        ...bands(rings, EDGE_T, { f, layer: 'edge', part: 'edge', b: 0, h: SLAB + 0.06, c: COLOURS.edge }),
        // A glass skin around each floor: the building's outline.
        ...bands([rings[0]], 0.12, { f, layer: 'facade', part: 'facade', b: SLAB, h: STOREY, c: COLOURS.glass }),
      ])),
      ...rooms.flatMap((r) => r.polygons.flatMap((rings) => [
        feature(rings, { f: r.f, layer: 'solid', part: 'tile', b: SLAB, h: SLAB + TILE_H, c: ROOM_COLOURS[r.kind], rid: r.id }),
        // White walls with a dark top edge, so the plan reads from above.
        ...bands(rings, WALL_T, { f: r.f, layer: 'solid', part: 'wall', b: SLAB, h: SLAB + WALL_H - WALL_TOP_H, c: COLOURS.wall, rid: r.id }),
        ...bands(rings, WALL_T, { f: r.f, layer: 'solid', part: 'wall', b: SLAB + WALL_H - WALL_TOP_H, h: SLAB + WALL_H, c: COLOURS.wallTop, rid: r.id }),
      ])),
    ]),
    outlines,
    ground: Math.max(0, floors.findIndex((fl) => !BASEMENT.test(fl.name))),
    rooms,
  }
}

const KIND_WORDS: Partial<Record<RoomKind, string>> = { toilet: 'WC', lift: 'Lift', stairs: 'Stairs' }

/** What a room's label says: its code, with a word for toilets, lifts and stairs. */
export function roomLabel(room: Room): string | null {
  const word = KIND_WORDS[room.kind]
  if (!word) return room.code
  return room.code ? `${room.code} · ${word}` : word
}

/**
 * What the first line of a room's label says (#212): a word for toilets, lifts
 * and stairs, otherwise the room's name. Null when the name is empty or only
 * repeats the code, so the label shows just the code.
 */
export function roomName(room: Room): string | null {
  const word = KIND_WORDS[room.kind]
  if (word) return word
  const name = room.name.trim()
  return name && name !== room.code && !PLACEHOLDER_NAME.test(name) ? name : null
}

/** Names the map source gives spaces it has no real name for ("Unclassified Facilities", "Nonasgn Rentable"). */
const PLACEHOLDER_NAME = /^(unclassified|nonasgn|non-assignable|unassigned)\b/i

const collection = (features: Feature[]): FeatureCollection => ({ type: 'FeatureCollection', features })

function square([x, y]: XY, size: number): XY[] {
  const s = size / 2
  return [[x - s, y - s], [x + s, y - s], [x + s, y + s], [x - s, y + s], [x - s, y - s]]
}

/**
 * A closed band `t` metres wide, centred on a ring, as a polygon with a hole:
 * the outer side, then the inner side wound the other way. Corners are
 * mitred, and very sharp ones are cut short. Null for a ring too small to draw.
 */
export function band(ring: XY[], t: number): XY[][] | null {
  // Without the closing point and points less than 5 cm apart.
  const pts = ring.slice(0, -1).filter((p, i, all) => Math.hypot(p[0] - all[(i + 1) % all.length][0], p[1] - all[(i + 1) % all.length][1]) >= 0.05)
  if (pts.length < 3) return null
  const left: XY[] = []
  const right: XY[] = []
  const normal = (a: XY, b: XY): XY => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]
  }
  pts.forEach((p, i) => {
    const n1 = normal(pts[(i - 1 + pts.length) % pts.length], p)
    const n2 = normal(p, pts[(i + 1) % pts.length])
    const sum = Math.hypot(n1[0] + n2[0], n1[1] + n2[1])
    // Along the corner's bisector; straight back along the normal where the ring doubles back.
    const m: XY = sum < 1e-6 ? n1 : [(n1[0] + n2[0]) / sum, (n1[1] + n2[1]) / sum]
    const len = Math.min(t / 2 / Math.max(m[0] * n1[0] + m[1] * n1[1], 1e-6), 2 * t)
    left.push([p[0] + m[0] * len, p[1] + m[1] * len])
    right.push([p[0] - m[0] * len, p[1] - m[1] * len])
  })
  const close = (r: XY[]): XY[] => [...r, r[0]]
  const [outer, inner] = ringArea(close(left)) >= ringArea(close(right)) ? [left, right] : [right, left]
  return [close(outer), close(inner).reverse()]
}

export function ringArea(ring: XY[]) {
  let sum = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) sum += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1])
  return Math.abs(sum) / 2
}

function polygonsArea(polygons: XY[][][]) {
  return polygons.reduce((total, [outer, ...holes]) => total + ringArea(outer) - holes.reduce((h, ring) => h + ringArea(ring), 0), 0)
}

/** Whether a plan point is inside a polygon (outer ring, then holes). */
export function inPolygon(p: XY, [outer, ...holes]: XY[][]) {
  return inRing(p, outer) && !holes.some((ring) => inRing(p, ring))
}

function inRing([x, y]: XY, ring: XY[]) {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i]
    const [cx, cy] = ring[j]
    if (ay > y !== cy > y && x < ((cx - ax) * (y - ay)) / (cy - ay) + ax) hit = !hit
  }
  return hit
}

/** The smallest room on floor `f` under a plan point, so a room inside a bigger one can be picked. */
export function roomAt(rooms: RoomPlan[], f: number, p: XY): RoomPlan | null {
  let best: RoomPlan | null = null
  for (const r of rooms) {
    if (r.f === f && r.polygons.some((poly) => inPolygon(p, poly)) && (!best || r.area < best.area)) best = r
  }
  return best
}
