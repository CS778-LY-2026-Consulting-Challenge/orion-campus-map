// Furniture for each room, from its kind and its shape (the diorama's interiors).
// The school data has no furniture, so every room of a kind is furnished by the
// same rule: a grid of modules (a study table with chairs, a café table, an
// office desk...) laid along the room's longest wall, keeping the modules that
// fit inside the room. Any building gets furnished rooms with no extra work.
import type { RoomKind } from '../../../shared/types'
import type { XY } from '../frame'
import { inPolygon, type RoomPlan } from '../scene'

/**
 * One primitive, centred at x, y, z (metres above the floor), turned `rot`
 * radians about the vertical and, optionally, leaned `tilt` radians: a box, a
 * cylinder, a leafy ball, a grass blade, a cupped petal, a five-petalled
 * blossom, a trumpet flower, a rough rock or a soft shadow lying on the ground.
 */
export type Part = {
  shape: 'box' | 'cyl' | 'leaf' | 'blade' | 'petal' | 'bloom' | 'trumpet' | 'rock' | 'blob'
  x: number; y: number; z: number; sx: number; sy: number; sz: number; rot: number; colour: string
  tilt?: number
}

/** A module's parts, in its own frame: u along the room's long wall, v across, z up. */
type Piece = { shape: Part['shape']; u: number; v: number; z: number; su: number; sv: number; sz: number; colour: string }
type Module = { /** half size along u and v, with room to pull out chairs */ hu: number; hv: number; pieces: Piece[] }

const box = (u: number, v: number, z: number, su: number, sv: number, sz: number, colour: string): Piece => ({ shape: 'box', u, v, z, su, sv, sz, colour })
const cyl = (u: number, v: number, z: number, r: number, h: number, colour: string): Piece => ({ shape: 'cyl', u, v, z, su: r * 2, sv: r * 2, sz: h, colour })
const leaf = (u: number, v: number, z: number, r: number, colour: string): Piece => ({ shape: 'leaf', u, v, z, su: r * 2, sv: r * 2, sz: r * 2, colour })

const chair = (u: number, v: number, facing: 1 | -1, colour: string): Piece[] => [
  box(u, v, 0.45, 0.46, 0.46, 0.08, colour),
  box(u, v - facing * 0.21, 0.7, 0.46, 0.06, 0.46, colour),
]
const plant = (u: number, v: number, s = 1): Piece[] => [
  cyl(u, v, 0.22 * s, 0.22 * s, 0.44 * s, '#C98A5C'),
  leaf(u, v, 0.78 * s, 0.42 * s, '#5F9A4E'),
  leaf(u + 0.18 * s, v + 0.1 * s, 1.05 * s, 0.28 * s, '#6FAA5A'),
]

const WOOD = '#C9A27C'
const MODULES = {
  /** A shared study table with four chairs and two laptops. */
  studyTable: { hu: 1.55, hv: 1.45, pieces: [
    box(0, 0, 0.74, 1.8, 1.0, 0.06, WOOD), box(-0.78, 0, 0.36, 0.08, 0.86, 0.7, '#8C6A4F'), box(0.78, 0, 0.36, 0.08, 0.86, 0.7, '#8C6A4F'),
    ...chair(-0.45, -0.85, 1, '#5E8C74'), ...chair(0.45, -0.85, 1, '#5E8C74'), ...chair(-0.45, 0.85, -1, '#5E8C74'), ...chair(0.45, 0.85, -1, '#5E8C74'),
    box(-0.45, -0.22, 0.79, 0.34, 0.24, 0.03, '#3A3F47'), box(0.45, 0.22, 0.79, 0.34, 0.24, 0.03, '#3A3F47'),
  ] },
  /** A desk for two, all facing the same way. */
  classDesk: { hu: 1.15, hv: 0.85, pieces: [
    box(0, 0.1, 0.74, 1.6, 0.6, 0.05, '#E2CFB4'), box(0, 0.36, 0.38, 1.5, 0.05, 0.7, '#B79B7C'),
    ...chair(-0.4, -0.42, 1, '#E29A5B'), ...chair(0.4, -0.42, 1, '#E29A5B'),
  ] },
  /** A lab bench with stools. */
  labBench: { hu: 1.9, hv: 1.25, pieces: [
    box(0, 0, 0.45, 3.2, 0.9, 0.9, '#E6ECF1'), box(0, 0, 0.93, 3.3, 1.0, 0.06, '#5B6470'),
    cyl(-1, -0.8, 0.3, 0.18, 0.6, '#5C8FB5'), cyl(0, -0.8, 0.3, 0.18, 0.6, '#5C8FB5'), cyl(1, -0.8, 0.3, 0.18, 0.6, '#5C8FB5'),
    cyl(-1, 0.8, 0.3, 0.18, 0.6, '#5C8FB5'), cyl(0, 0.8, 0.3, 0.18, 0.6, '#5C8FB5'), cyl(1, 0.8, 0.3, 0.18, 0.6, '#5C8FB5'),
  ] },
  /** A round café table with three chairs. */
  cafe: { hu: 1.25, hv: 1.25, pieces: [
    cyl(0, 0, 0.74, 0.5, 0.05, '#F6F2EA'), cyl(0, 0, 0.37, 0.06, 0.72, '#4A4F57'),
    cyl(0.78, 0, 0.23, 0.2, 0.46, '#D98B5F'), cyl(-0.4, 0.68, 0.23, 0.2, 0.46, '#D98B5F'), cyl(-0.4, -0.68, 0.23, 0.2, 0.46, '#D98B5F'),
  ] },
  /** An office desk with a screen and a chair. */
  office: { hu: 1.3, hv: 1.15, pieces: [
    box(0, 0.2, 0.74, 1.6, 0.8, 0.05, '#F2F0EC'), box(-0.7, 0.2, 0.37, 0.06, 0.74, 0.72, '#A7A39C'), box(0.7, 0.2, 0.37, 0.06, 0.74, 0.72, '#A7A39C'),
    box(0, 0.45, 1.02, 0.62, 0.05, 0.4, '#2F333A'), ...chair(0, -0.45, 1, '#4A5060'),
  ] },
  /** A toilet cubicle. */
  stall: { hu: 0.7, hv: 0.85, pieces: [
    box(-0.66, 0, 0.95, 0.05, 1.5, 1.6, '#BFC6D4'), box(0.66, 0, 0.95, 0.05, 1.5, 1.6, '#BFC6D4'),
    cyl(0, 0.3, 0.2, 0.2, 0.4, '#FFFFFF'),
  ] },
  /** Storage shelving. */
  shelf: { hu: 1.05, hv: 0.6, pieces: [
    box(0, 0, 0.95, 1.8, 0.45, 1.9, '#9A8F84'), box(-0.4, 0, 1.3, 0.5, 0.4, 0.3, '#D9B58C'), box(0.35, 0, 0.6, 0.6, 0.4, 0.3, '#A8C2D8'),
  ] },
  /** A sofa, a low table and a plant, for open areas. */
  lounge: { hu: 2.2, hv: 1.8, pieces: [
    box(0, -0.6, 0.25, 1.9, 0.8, 0.42, '#8EA6C9'), box(0, -0.95, 0.6, 1.9, 0.2, 0.62, '#7D95BA'),
    cyl(0, 0.35, 0.2, 0.45, 0.4, WOOD), ...plant(1.5, 0.6),
  ] },
  plant: { hu: 0.6, hv: 0.6, pieces: plant(0, 0, 1.2) },
} satisfies Record<string, Module>

/** A module, how far apart its copies stand, how many at most, and how far it keeps from the walls. */
type Layout = { module: Module; gap: number; max: number; clear?: number }

/** Room names say more than the source's kinds: "Study area" is filed as a service room. */
const BY_NAME: [RegExp, RoomKind | 'lounge'][] = [
  [/kitchen|caf[eé]|food|dining|eat/i, 'food'],
  [/study|reading|learning|library|silent|quiet/i, 'study'],
  [/common room|lounge|foyer|atrium|lobby|commons/i, 'lounge'],
  [/meeting|seminar|tutorial|class|lecture|teaching|training/i, 'teaching'],
  [/office|admin|support|reception|help ?desk/i, 'office'],
]

/** Which module a room gets, how far apart, and how many at most; big rooms get more. */
function layoutFor(room: RoomPlan): Layout | null {
  const named = room.name ? BY_NAME.find(([pattern]) => pattern.test(room.name!))?.[1] : undefined
  const kind = room.kind === 'toilet' || room.kind === 'lift' || room.kind === 'stairs' ? room.kind : named ?? room.kind
  const many = (per: number, cap: number) => Math.max(1, Math.min(cap, Math.round(room.area / per)))
  if (kind === 'lounge') return { module: MODULES.lounge, gap: 2.5, max: many(30, 12) }
  const kinds: Record<RoomKind, Layout | null> = {
    study: room.area < 14 ? { module: MODULES.classDesk, gap: 0.3, max: 4 } : { module: MODULES.studyTable, gap: 0.8, max: many(10, 60) },
    teaching: { module: MODULES.classDesk, gap: 0.25, max: many(3, 60) },
    lab: { module: MODULES.labBench, gap: 0.6, max: many(12, 20) },
    food: { module: MODULES.cafe, gap: 0.6, max: many(7, 50) },
    office: { module: MODULES.office, gap: 0.4, max: many(8, 16) },
    toilet: { module: MODULES.stall, gap: 0.05, max: 8, clear: 0.05 },
    service: { module: MODULES.shelf, gap: 0.6, max: many(25, 16) },
    lift: null,
    stairs: null,
    other: room.area > 60 ? { module: MODULES.lounge, gap: 4, max: many(80, 6) } : room.area > 10 ? { module: MODULES.plant, gap: 4, max: 2 } : null,
  }
  return kinds[kind]
}

/** The direction of the room's longest wall, in radians. */
function longAxis(room: RoomPlan) {
  let best = 0
  let angle = 0
  for (const [outer] of room.polygons) {
    for (let i = 1; i < outer.length; i++) {
      const dx = outer[i][0] - outer[i - 1][0]
      const dy = outer[i][1] - outer[i - 1][1]
      const len = Math.hypot(dx, dy)
      if (len > best) { best = len; angle = Math.atan2(dy, dx) }
    }
  }
  return angle
}

const inside = (room: RoomPlan, p: XY) => room.polygons.some((poly) => inPolygon(p, poly))

export function furnishRoom(room: RoomPlan): Part[] {
  if (room.kind === 'lift') return liftCar(room)
  if (room.kind === 'stairs') return stairs(room)
  const layout = layoutFor(room)
  if (!layout) return []
  const { module, gap, max, clear = 0.25 } = layout
  const a = longAxis(room)
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const toWorld = (u: number, v: number): XY => [u * cos - v * sin, u * sin + v * cos]
  const toLocal = ([x, y]: XY): [number, number] => [x * cos + y * sin, -x * sin + y * cos]
  const local = room.polygons.flatMap(([outer]) => outer.map(toLocal))
  const minU = Math.min(...local.map((p) => p[0]))
  const maxU = Math.max(...local.map((p) => p[0]))
  const minV = Math.min(...local.map((p) => p[1]))
  const maxV = Math.max(...local.map((p) => p[1]))
  // Clear of the walls, then a grid centred in the room.
  const hu = module.hu + clear
  const hv = module.hv + clear
  const stepU = module.hu * 2 + gap
  const stepV = module.hv * 2 + gap
  const nu = Math.max(1, Math.floor((maxU - minU - 2 * hu) / stepU) + 1)
  const nv = Math.max(1, Math.floor((maxV - minV - 2 * hv) / stepV) + 1)
  const startU = (minU + maxU) / 2 - ((nu - 1) * stepU) / 2
  const startV = (minV + maxV) / 2 - ((nv - 1) * stepV) / 2
  const parts: Part[] = []
  let placed = 0
  for (let i = 0; i < nu && placed < max; i++) {
    for (let j = 0; j < nv && placed < max; j++) {
      const u = startU + i * stepU
      const v = startV + j * stepV
      const corners: XY[] = [[u - hu, v - hv], [u + hu, v - hv], [u + hu, v + hv], [u - hu, v + hv]].map(([cu, cv]) => toWorld(cu, cv))
      if (!corners.every((c) => inside(room, c))) continue
      placed++
      for (const p of module.pieces) {
        const [x, y] = toWorld(u + p.u, v + p.v)
        parts.push({ shape: p.shape, x, y, z: p.z, sx: p.su, sy: p.sv, sz: p.sz, rot: a, colour: p.colour })
      }
    }
  }
  return parts
}

/** A lift car in the middle of the shaft. */
function liftCar(room: RoomPlan): Part[] {
  const s = Math.max(1.1, Math.min(2.2, Math.sqrt(room.area) * 0.7))
  return [
    { shape: 'box', x: room.point[0], y: room.point[1], z: 1.2, sx: s, sy: s, sz: 2.4, rot: longAxis(room), colour: '#B9BEC6' },
    { shape: 'box', x: room.point[0], y: room.point[1], z: 2.45, sx: s + 0.1, sy: s + 0.1, sz: 0.1, rot: longAxis(room), colour: '#7D838C' },
  ]
}

/** A short flight of steps along the stairwell, rising to the next floor. */
function stairs(room: RoomPlan): Part[] {
  const a = longAxis(room)
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const span = Math.max(1.5, Math.min(6, Math.sqrt(room.area) * 1.1))
  const width = Math.max(0.9, Math.min(1.8, room.area / span / 2))
  const n = 9
  const run = span / n
  return Array.from({ length: n }, (_, k): Part => {
    const u = -span / 2 + run * (k + 0.5)
    const h = 0.32 * (k + 1)
    return { shape: 'box', x: room.point[0] + u * cos, y: room.point[1] + u * sin, z: h / 2, sx: run, sy: width, sz: h, rot: a, colour: '#E4DED4' }
  })
}
