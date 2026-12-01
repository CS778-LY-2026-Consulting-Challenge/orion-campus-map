// PROTOTYPE (#120) variant D: a made-up seven-storey building, "Orion Hall".
// Not University data. Rooms, facilities and states are invented for the demo.
// Coordinates are metres from the building's south-west corner; toLngLat places
// them near longitude 0, latitude 0.
import type * as GeoJSON from 'geojson'
import { rect, toLngLat } from '../data'

export const W = 72 // building width (x), metres
export const D = 36 // building depth (y), metres
export const STOREY = 4.2
export const SLAB = 0.3
export const WALL_H = 2.6

export const LEVELS = [
  { name: 'G', title: 'Foyer and café' },
  { name: '1', title: 'Study commons' },
  { name: '2', title: 'Seminars and kitchen' },
  { name: '3', title: 'Computer labs' },
  { name: '4', title: 'Science labs' },
  { name: '5', title: 'Quiet study and offices' },
  { name: '6', title: 'Meeting rooms and terrace' },
] as const

export type Kind =
  | 'foyer' | 'cafe' | 'lecture' | 'teaching' | 'meeting' | 'study' | 'lab' | 'wetlab' | 'office' | 'kitchen'
  | 'toilet' | 'lift' | 'stairs' | 'store' | 'terrace' | 'atrium' | 'void' | 'corridor' | 'event' | 'print'

export type Room = { id: number; floor: number; code: string; name: string; kind: Kind; x: number; y: number; w: number; h: number }

export const KIND_LABEL: Record<Kind, string> = {
  foyer: 'Foyer', cafe: 'Café', lecture: 'Lecture theatre', teaching: 'Teaching room', meeting: 'Meeting room',
  study: 'Study space', lab: 'Computer lab', wetlab: 'Science lab', office: 'Office', kitchen: 'Kitchen',
  toilet: 'Toilets', lift: 'Lift', stairs: 'Stairs', store: 'Store', terrace: 'Terrace', atrium: 'Atrium',
  void: 'Atrium', corridor: 'Corridor', event: 'Event space', print: 'Print room',
}

export const TILE: Record<Kind, string> = {
  foyer: '#e8e0cf', cafe: '#dcc19c', lecture: '#b9c8e8', teaching: '#aec8ea', meeting: '#c9bbea', study: '#b7e2c2',
  lab: '#bccff2', wetlab: '#c6e7ef', office: '#e8d7bd', kitchen: '#f3d9a0', toilet: '#d2dbe6', lift: '#aeb7c3',
  stairs: '#c9c2b6', store: '#cfd3d9', terrace: '#c49f72', atrium: '#efe6d2', void: '#ffffff', corridor: '#eef1f5',
  event: '#d8cbea', print: '#d3d9e3',
}

type Item = [Kind, string, number]

// Floor plans: a south band (y 0–14) split around a fixed core (x 30–46), a
// corridor (y 14–18) and a north band (y 18–36) between two stair cores.
const PLANS: { southLeft: Item[]; southRight: Item[]; north: Item[] }[] = [
  { southLeft: [['foyer', 'Main foyer', 30]], southRight: [['cafe', 'Café', 26]],
    north: [['lecture', 'Lecture theatre', 26], ['atrium', 'Atrium', 18], ['kitchen', 'Student kitchen', 10], ['print', 'Print room', 10]] },
  { southLeft: [['study', 'Study commons', 30]], southRight: [['meeting', 'Group room A', 8.6], ['meeting', 'Group room B', 8.7], ['meeting', 'Group room C', 8.7]],
    north: [['study', 'Study booths', 26], ['void', 'Atrium', 18], ['teaching', 'Seminar room', 10], ['teaching', 'Seminar room', 10]] },
  { southLeft: [['teaching', 'Seminar room', 10], ['teaching', 'Seminar room', 10], ['teaching', 'Seminar room', 10]], southRight: [['kitchen', 'Kitchen and lounge', 12], ['teaching', 'Tutorial room', 14]],
    north: [['teaching', 'Tutorial room', 13], ['teaching', 'Tutorial room', 13], ['void', 'Atrium', 18], ['study', 'Project space', 20]] },
  { southLeft: [['lab', 'Computer lab', 15], ['lab', 'Computer lab', 15]], southRight: [['lab', 'Computer lab', 14], ['print', 'Print and scan', 12]],
    north: [['lab', 'Computer lab', 26], ['office', 'Help desk', 10], ['lab', 'Collaboration lab', 28]] },
  { southLeft: [['wetlab', 'Teaching lab', 30]], southRight: [['store', 'Prep room', 10], ['wetlab', 'Chemistry lab', 16]],
    north: [['wetlab', 'Research lab', 20], ['lab', 'Instrument room', 12], ['study', 'Write-up space', 32]] },
  { southLeft: [['study', 'Quiet study', 30]], southRight: [['office', 'Office', 6.5], ['office', 'Office', 6.5], ['office', 'Office', 6.5], ['office', 'Office', 6.5]],
    north: [['study', 'Reading room', 36], ['kitchen', 'Staff kitchen', 10], ['office', 'Office', 9], ['office', 'Office', 9]] },
  { southLeft: [['meeting', 'Meeting room', 10], ['meeting', 'Meeting room', 10], ['meeting', 'Meeting room', 10]], southRight: [['terrace', 'Roof terrace', 26]],
    north: [['event', 'Event space', 36], ['meeting', 'Board room', 14], ['meeting', 'Meeting room', 14]] },
]

function buildRooms(): Room[] {
  const rooms: Room[] = []
  let id = 1
  LEVELS.forEach((_, f) => {
    let n = 1
    const code = (kind: Kind) => (kind === 'corridor' || kind === 'void' ? '' : `OH ${f}${String(n++).padStart(2, '0')}`)
    const add = (kind: Kind, name: string, x: number, y: number, w: number, h: number) =>
      rooms.push({ id: id++, floor: f, code: code(kind), name, kind, x, y, w, h })
    const row = (items: Item[], x0: number, y: number, h: number) => {
      let x = x0
      for (const [kind, name, w] of items) {
        add(kind, name, x, y, w, h)
        x += w
      }
    }
    const p = PLANS[f]
    row(p.southLeft, 0, 0, 14)
    add('toilet', 'Toilets (men)', 30, 0, 4, 14)
    add('toilet', 'Toilets (women)', 34, 0, 4, 14)
    add('toilet', 'Accessible toilet', 38, 6, 3, 8)
    add('store', 'Plant room', 38, 0, 8, 6)
    add('store', 'Lift shafts', 41, 6, 5, 5.5)
    add('lift', 'Lift 1', 41, 11.5, 2.5, 2.5)
    add('lift', 'Lift 2', 43.5, 11.5, 2.5, 2.5)
    row(p.southRight, 46, 0, 14)
    add('corridor', 'Corridor', 0, 14, W, 4)
    add('stairs', 'West stairs', 0, 18, 4, 6)
    add('store', 'Store', 0, 24, 4, 12)
    row(p.north, 4, 18, 18)
    add('stairs', 'East stairs', 68, 18, 4, 6)
    add('store', 'Store', 68, 24, 4, 12)
  })
  return rooms
}

export const ROOMS = buildRooms()

// Made-up details for the room card: rough seat count, opening hours and what
// the room has. Demo only, not University data.
const ROOM_INFO: Partial<Record<Kind, { perM2?: number; hours: string; features: string[] }>> = {
  foyer: { hours: '7am to 10pm', features: ['Information screens', 'Seating', 'Lift and stairs'] },
  cafe: { perM2: 0.3, hours: '7:30am to 4pm weekdays', features: ['Food and coffee', 'Microwave', 'Power at the bench'] },
  lecture: { perM2: 0.42, hours: '8am to 7pm weekdays', features: ['Projector and screen', 'Lecture recording', 'Tiered seats'] },
  teaching: { perM2: 0.25, hours: '8am to 9pm', features: ['Projector', 'Whiteboard', 'Movable tables'] },
  meeting: { perM2: 0.2, hours: '8am to 9pm', features: ['Screen for laptops', 'Whiteboard', 'Book online'] },
  study: { perM2: 0.25, hours: '7am to 10pm', features: ['Power at most seats', 'Wi-Fi', 'Quiet'] },
  lab: { perM2: 0.2, hours: '8am to 10pm', features: ['Computers with course software', 'Printer nearby', 'Card access after 6pm'] },
  wetlab: { perM2: 0.12, hours: 'Booked classes only', features: ['Fume cupboards', 'Safety shower', 'Lab coat needed'] },
  office: { hours: 'Staff, 9am to 5pm', features: ['Staff only'] },
  kitchen: { perM2: 0.12, hours: '7am to 10pm', features: ['Microwaves', 'Hot water', 'Sink and fridge'] },
  toilet: { hours: '7am to 10pm', features: ['Hand dryers'] },
  print: { hours: '7am to 10pm', features: ['Print, copy and scan', 'Pay by student card'] },
  event: { perM2: 0.35, hours: 'Booked events', features: ['Sound system', 'Book for events'] },
  terrace: { perM2: 0.1, hours: 'Fine weather, 8am to 6pm', features: ['Outdoor seats', 'Shade umbrellas'] },
  lift: { hours: '6am to 11pm', features: ['Stops at every level'] },
  stairs: { hours: 'Always open', features: ['Stops at every level'] },
}
export function roomDetails(r: Room) {
  const info = ROOM_INFO[r.kind]
  if (!info) return null
  const features = r.name.startsWith('Accessible') ? ['Accessible', 'Baby change'] : info.features
  return { seats: info.perM2 ? Math.round((r.w * r.h * info.perM2) / 2) * 2 : null, hours: info.hours, features }
}

// ---------------------------------------------------------------- facilities
export type FacilityType = 'water' | 'microwave' | 'toilet' | 'study' | 'printer'
export type State = 'working' | 'not-working' | 'unknown'
export type Facility = { id: number; type: FacilityType; name: string; floor: number; roomId: number; x: number; y: number; state: State; minutesAgo: number | null }

export const FACILITY_LABEL: Record<FacilityType, string> = {
  water: 'Drinking water', microwave: 'Microwave', toilet: 'Toilet', study: 'Study space', printer: 'Printer',
}
export const BASIC_TYPES: FacilityType[] = ['water', 'microwave', 'toilet', 'study']

function stateFor(id: number): { state: State; minutesAgo: number | null } {
  if (id % 7 === 3) return { state: 'not-working', minutesAgo: (id * 7) % 50 + 5 }
  if (id % 5 === 2) return { state: 'unknown', minutesAgo: null }
  return { state: 'working', minutesAgo: (id * 13) % 110 + 2 }
}

function buildFacilities(): Facility[] {
  const out: Facility[] = []
  let id = 1001
  const add = (type: FacilityType, room: Room, x: number, y: number, name = FACILITY_LABEL[type]) => {
    out.push({ id, type, name, floor: room.floor, roomId: room.id, x, y, ...stateFor(id) })
    id++
  }
  for (const r of ROOMS) {
    if (r.kind === 'corridor') add('water', r, 28.6, 14.45, 'Drinking water')
    if (r.kind === 'kitchen') {
      add('microwave', r, r.x + r.w * 0.35, r.y + r.h - 0.55)
      if (r.w >= 10) add('microwave', r, r.x + r.w * 0.55, r.y + r.h - 0.55)
    }
    if (r.kind === 'cafe') add('microwave', r, r.x + 2.2, r.y + r.h - 0.55, 'Microwave (café)')
    if (r.kind === 'toilet') add('toilet', r, r.x + r.w / 2, r.y + r.h - 1.2, r.name)
    if (r.kind === 'study') add('study', r, r.x + 1.2, r.y + (r.y < 14 ? r.h - 1.2 : 1.2), r.name)
    if (r.kind === 'print') add('printer', r, r.x + 1.6, r.y + 1.0)
  }
  return out
}

export const FACILITIES = buildFacilities()

// "Basics known x/4": a type counts as known on a floor when one of its
// facilities has a known state. A made-up list marks some types as known to be
// absent, so the count also shows that answer.
const KNOWN_ABSENT: Record<number, FacilityType[]> = { 3: ['microwave'], 4: ['microwave'], 6: [] }
export function floorProgress(f: number) {
  return BASIC_TYPES.map((t) => {
    const fs = FACILITIES.filter((x) => x.floor === f && x.type === t)
    const known = fs.some((x) => x.state !== 'unknown') || (KNOWN_ABSENT[f] ?? []).includes(t)
    return { type: t, known, present: fs.length > 0 }
  })
}

// ---------------------------------------------------------------- geometry
export type Box = { x: number; y: number; w: number; d: number; z: number; h: number; c: string }

export function roomById(id: number | null) {
  return id === null ? null : ROOMS.find((r) => r.id === id) ?? null
}
export function facilityById(id: number | null) {
  return id === null ? null : FACILITIES.find((f) => f.id === id) ?? null
}

type Props = Record<string, string | number>
const feature = (id: number | undefined, coords: [number, number][], props: Props): GeoJSON.Feature<GeoJSON.Polygon> => ({
  type: 'Feature', ...(id !== undefined ? { id } : {}), geometry: { type: 'Polygon', coordinates: [coords] }, properties: props,
})
export const boxFeature = (b: Box, props: Props, id?: number) =>
  feature(id, rect(b.x, b.y, b.w, b.d), { b: b.z, h: b.z + b.h, c: b.c, ...props })

export function slabs(): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: LEVELS.map((_, f) => boxFeature({ x: -0.3, y: -0.3, w: W + 0.6, d: D + 0.6, z: 0, h: SLAB, c: '#dfe5eb' }, { f })),
  }
}

// A thin band around each slab edge: it outlines every floor, so the stack
// still reads where a floor is faded out.
export function edges(): GeoJSON.FeatureCollection {
  const e = 0.45
  const t = 0.35
  const h = SLAB + 0.06
  const bands: [number, number, number, number][] = [
    [-e, -e, W + 2 * e, t], [-e, D + e - t, W + 2 * e, t], [-e, -e, t, D + 2 * e], [W + e - t, -e, t, D + 2 * e],
  ]
  return {
    type: 'FeatureCollection',
    features: LEVELS.flatMap((_, f) => bands.map(([x, y, w, d]) => boxFeature({ x, y, w, d, z: 0, h, c: '#ffffff' }, { f }))),
  }
}

export function tiles(): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: ROOMS.filter((r) => r.kind !== 'void').map((r) =>
      boxFeature({ x: r.x + 0.05, y: r.y + 0.05, w: r.w - 0.1, d: r.h - 0.1, z: SLAB, h: 0.08, c: TILE[r.kind] }, { f: r.floor, kind: r.kind, rid: r.id }, r.id)),
  }
}

// Walls around each room, drawn like an architect's model: white walls with a
// dark top edge so the plan reads from above, a door gap on the corridor side,
// and glass fronts on rooms people look into (meeting, study, labs). Low glass
// rails around atrium voids; nothing around corridors and the open terrace.
const WALL = '#fbfcfd'
const WALL_TOP = '#8796a8'
const GLASS_WALL = '#cfe6f8'
const GLASS_FRONT: Kind[] = ['meeting', 'study', 'lab', 'teaching', 'cafe']
const DOOR = 1.3
export function walls(): GeoJSON.FeatureCollection {
  const out: GeoJSON.Feature[] = []
  const t = 0.18
  for (const r of ROOMS) {
    if (r.kind === 'corridor' || r.kind === 'terrace' || r.kind === 'atrium') continue
    const props = { f: r.floor, rid: r.id, kind: r.kind }
    if (r.kind === 'void') {
      for (const [x, y, w, d] of ring(r, t)) out.push(boxFeature({ x, y, w, d, z: SLAB, h: 1.1, c: GLASS_WALL }, props))
      continue
    }
    // Which side faces the corridor (y 14 to 18), if any.
    const north = Math.abs(r.y + r.h - 14) < 0.01
    const south = Math.abs(r.y - 18) < 0.01
    const doorX = r.x + Math.min(1, r.w * 0.2)
    const wall = (x: number, y: number, w: number, d: number, c: string) => {
      if (w <= 0.01 || d <= 0.01) return
      out.push(boxFeature({ x, y, w, d, z: SLAB, h: WALL_H - 0.06, c }, props))
      out.push(boxFeature({ x, y, w, d, z: SLAB + WALL_H - 0.06, h: 0.06, c: WALL_TOP }, props))
    }
    const front = GLASS_FRONT.includes(r.kind) ? GLASS_WALL : WALL
    for (const [x, y, w, d] of ring(r, t)) {
      const isFront = (north && y > r.y + r.h - t - 0.01 && d === t) || (south && y < r.y + 0.01 && d === t && w === r.w)
      if (!isFront) {
        wall(x, y, w, d, WALL)
        continue
      }
      // Split the corridor wall around the door.
      const w1 = doorX - r.x
      wall(x, y, w1, d, front)
      wall(doorX + DOOR, y, r.x + r.w - doorX - DOOR, d, front)
    }
  }
  return { type: 'FeatureCollection', features: out }
}
const ring = (r: Room, t: number): [number, number, number, number][] => [
  [r.x, r.y, r.w, t], [r.x, r.y + r.h - t, r.w, t], [r.x, r.y, t, r.h], [r.x + r.w - t, r.y, t, r.h],
]

// Glass facade with mullions around each floor: the building's outline.
const GLASS = '#9fd0f5'
export function facade(): GeoJSON.FeatureCollection {
  const out: GeoJSON.Feature[] = []
  const t = 0.12
  const h = STOREY - SLAB
  LEVELS.forEach((_, f) => {
    const terrace = f === 6
    const panels: [number, number, number, number][] = [
      [0, -t, W, t], [0, D, W, t], [-t, 0, t, D], [W, 0, t, D],
    ]
    for (const [x, y, w, d] of panels) {
      if (terrace && y === -t) {
        out.push(boxFeature({ x, y, w: 46, d, z: SLAB, h, c: GLASS }, { f, part: 'glass' }))
        out.push(boxFeature({ x: 46, y, w: 26, d, z: SLAB, h: 1.1, c: GLASS }, { f, part: 'glass' }))
        continue
      }
      if (terrace && x === W) {
        out.push(boxFeature({ x, y: 14, w, d: 22, z: SLAB, h, c: GLASS }, { f, part: 'glass' }))
        out.push(boxFeature({ x, y: 0, w, d: 14, z: SLAB, h: 1.1, c: GLASS }, { f, part: 'glass' }))
        continue
      }
      out.push(boxFeature({ x, y, w, d, z: SLAB, h, c: GLASS }, { f, part: 'glass' }))
    }
    const mullion = (x: number, y: number, hh: number) =>
      out.push(boxFeature({ x: x - 0.12, y: y - 0.12, w: 0.24, d: 0.24, z: SLAB, h: hh, c: '#5d7186' }, { f, part: 'mullion' }))
    for (let x = 0; x <= W; x += 3) {
      mullion(x, -t / 2, terrace && x > 46 ? 1.1 : h)
      mullion(x, D + t / 2, h)
    }
    for (let y = 3; y < D; y += 3) {
      mullion(-t / 2, y, h)
      mullion(W + t / 2, y, terrace && y < 14 ? 1.1 : h)
    }
  })
  return { type: 'FeatureCollection', features: out }
}

export const FOOTPRINT: [[number, number], [number, number]] = [toLngLat(-2, -4), toLngLat(W + 2, D + 2)]
