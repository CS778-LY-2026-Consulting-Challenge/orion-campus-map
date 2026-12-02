// The 3D view's geometry for one building: GeoJSON for MapLibre's
// fill-extrusion layers, and each room's plan for picking and labels.
//
// Every feature carries `f` (the floor's position from the bottom) and `b` and
// `h` (base and top in metres above its floor). The view adds each floor's
// height on top, so floors can move apart without new data.
import type { Feature, FeatureCollection, Polygon } from 'geojson'
import type { BuildingData, Room, RoomKind, Shape } from '../../shared/types'
import type { Frame, XY } from './frame'

export const STOREY = 4.2
export const SLAB = 0.3
const TILE_H = 0.08
const WALL_H = 2.6
const WALL_T = 0.18
const WALL_TOP_H = 0.06
const EDGE_T = 0.4
/** Size of the square drawn for a room the source has only as a point (S1-AC04). */
const POINT_ROOM = 1.6

export const COLOURS = {
  slab: '#dfe5eb',
  edge: '#ffffff',
  wall: '#fbfcfd',
  wallTop: '#8796a8',
  glass: '#9fd0f5',
  roof: '#d3dbe4',
}

export const ROOM_COLOURS: Record<RoomKind, string> = {
  study: '#b7e2c2',
  teaching: '#aec8ea',
  lab: '#bccff2',
  toilet: '#d2dbe6',
  food: '#dcc19c',
  service: '#e8e0cf',
  office: '#e8d7bd',
  lift: '#aeb7c3',
  stairs: '#c9c2b6',
  other: '#e6eaef',
}

/** A room's plan, for picking it under the pointer and placing its label. */
export type RoomPlan = {
  id: string
  /** The floor's position from the bottom. */
  f: number
  polygons: XY[][][]
  point: XY
  area: number
  label: string | null
  kind: RoomKind
}

export type Scene = {
  slabs: FeatureCollection
  edges: FeatureCollection
  tiles: FeatureCollection
  walls: FeatureCollection
  facades: FeatureCollection
  /** Each floor's outline, by position from the bottom. */
  outlines: XY[][][][]
  rooms: RoomPlan[]
}

type Props = { f: number; b: number; h: number; c: string; rid?: string }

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
    return { id: room.id, f, polygons, point, area: polygonsArea(polygons), label: roomLabel(room), kind: room.kind }
  })

  const feature = (rings: XY[][], props: Props): Feature<Polygon, Props> => ({
    type: 'Feature',
    geometry: { type: 'Polygon', coordinates: rings.map((ring) => ring.map(frame.toMap)) },
    properties: props,
  })
  const strips = (rings: XY[][], t: number, props: Props) =>
    rings.flatMap((ring) => edgeQuads(ring, t)).map((quad) => feature([quad], props))

  return {
    slabs: collection(outlines.flatMap((polys, f) => polys.map((rings) => feature(rings, { f, b: 0, h: SLAB, c: COLOURS.slab })))),
    edges: collection(outlines.flatMap((polys, f) => polys.flatMap((rings) => strips(rings, EDGE_T, { f, b: 0, h: SLAB + 0.06, c: COLOURS.edge })))),
    tiles: collection(rooms.flatMap((r) => r.polygons.map((rings) => feature(rings, { f: r.f, b: SLAB, h: SLAB + TILE_H, c: ROOM_COLOURS[r.kind], rid: r.id })))),
    // White walls with a dark top edge, so the plan reads from above.
    walls: collection(rooms.flatMap((r) => r.polygons.flatMap((rings) => [
      ...strips(rings, WALL_T, { f: r.f, b: SLAB, h: SLAB + WALL_H - WALL_TOP_H, c: COLOURS.wall, rid: r.id }),
      ...strips(rings, WALL_T, { f: r.f, b: SLAB + WALL_H - WALL_TOP_H, h: SLAB + WALL_H, c: COLOURS.wallTop, rid: r.id }),
    ]))),
    // A glass skin around each floor: the building's outline.
    facades: collection(outlines.flatMap((polys, f) => polys.flatMap((rings) => strips([rings[0]], 0.12, { f, b: SLAB, h: STOREY, c: COLOURS.glass })))),
    outlines,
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

const collection = (features: Feature[]): FeatureCollection => ({ type: 'FeatureCollection', features })

function square([x, y]: XY, size: number): XY[] {
  const s = size / 2
  return [[x - s, y - s], [x + s, y - s], [x + s, y + s], [x - s, y + s], [x - s, y - s]]
}

/** A thin closed quad along each edge of a ring, `t` metres thick, centred on the edge. */
export function edgeQuads(ring: XY[], t: number): XY[][] {
  const quads: XY[][] = []
  for (let i = 0; i + 1 < ring.length; i++) {
    const [ax, ay] = ring[i]
    const [bx, by] = ring[i + 1]
    const len = Math.hypot(bx - ax, by - ay)
    if (len < 0.05) continue
    const nx = (-(by - ay) / len) * (t / 2)
    const ny = ((bx - ax) / len) * (t / 2)
    quads.push([[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny], [ax + nx, ay + ny]])
  }
  return quads
}

function ringArea(ring: XY[]) {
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
