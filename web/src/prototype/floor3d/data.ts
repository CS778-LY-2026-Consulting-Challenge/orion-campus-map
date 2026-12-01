// PROTOTYPE (#120): throwaway. A made-up three-floor building for testing a 3D
// floor view on phones and laptops. Not University data. Coordinates sit near
// longitude 0, latitude 0 so nothing here maps onto a real campus.
import type * as GeoJSON from 'geojson'

export type RoomKind = 'teaching' | 'lab' | 'study' | 'toilet' | 'lift' | 'stairs' | 'corridor'

export type Room = {
  id: number
  code: string
  name: string
  kind: RoomKind
  floor: string
  // Rectangle in metres from the building's south-west corner.
  x: number
  y: number
  w: number
  h: number
}

export const FLOORS = ['G', '1', '2'] as const
export type FloorName = (typeof FLOORS)[number]

export const BUILDING = { width: 64, depth: 30 }

const METRES_PER_DEGREE = 111_320
// Near longitude 0, latitude 0, placed so the buildings sit in the middle of
// one zoom-16 map tile. Variant D floats its building high above the ground;
// MapLibre loads tiles for the ground it sees, which is then some way from the
// building, so a tile corner at the building would leave parts undrawn.
const ORIGIN = { lng: 0.00242, lat: 0.00258 }

export const CENTER: [number, number] = [
  ORIGIN.lng + BUILDING.width / 2 / METRES_PER_DEGREE,
  ORIGIN.lat + BUILDING.depth / 2 / METRES_PER_DEGREE,
]

export function toLngLat(x: number, y: number): [number, number] {
  return [ORIGIN.lng + x / METRES_PER_DEGREE, ORIGIN.lat + y / METRES_PER_DEGREE]
}

export function rect(x: number, y: number, w: number, h: number): [number, number][] {
  return [toLngLat(x, y), toLngLat(x + w, y), toLngLat(x + w, y + h), toLngLat(x, y + h), toLngLat(x, y)]
}

// Rooms on each floor: a row along the south side, a 4 m corridor, a row along
// the north side. Small rooms (toilets, lift, stairs) test whether taps land.
function floorRooms(floor: FloorName, startId: number): Room[] {
  const south: [RoomKind, string, number][] =
    floor === 'G'
      ? [['study', 'Study hall', 16], ['teaching', 'Seminar room', 10], ['toilet', 'Toilets', 3], ['lift', 'Lift', 2.5], ['stairs', 'Stairs', 3.5], ['teaching', 'Teaching room', 10], ['study', 'Group study', 19]]
      : floor === '1'
        ? [['lab', 'Computer lab', 14], ['lab', 'Computer lab', 12], ['toilet', 'Toilets', 3], ['lift', 'Lift', 2.5], ['stairs', 'Stairs', 3.5], ['teaching', 'Teaching room', 9], ['teaching', 'Teaching room', 9], ['study', 'Quiet study', 11]]
        : [['teaching', 'Lecture room', 22], ['toilet', 'Toilets', 3], ['lift', 'Lift', 2.5], ['stairs', 'Stairs', 3.5], ['lab', 'Lab', 15], ['study', 'Study pods', 18]]
  const north: [RoomKind, string, number][] =
    floor === 'G'
      ? [['teaching', 'Teaching room', 12], ['teaching', 'Teaching room', 12], ['toilet', 'Accessible toilet', 3], ['study', 'Kitchen and lounge', 14], ['lab', 'Lab', 23]]
      : floor === '1'
        ? [['study', 'Study booths', 10], ['study', 'Study booths', 10], ['toilet', 'Toilets', 3], ['teaching', 'Tutorial room', 8], ['teaching', 'Tutorial room', 8], ['teaching', 'Tutorial room', 8], ['lab', 'Lab', 17]]
        : [['teaching', 'Seminar room', 16], ['toilet', 'Toilets', 3], ['teaching', 'Seminar room', 16], ['lab', 'Lab', 29]]

  const rooms: Room[] = []
  let id = startId
  let number = 1
  const row = (items: [RoomKind, string, number][], y: number, h: number) => {
    let x = 0
    for (const [kind, name, w] of items) {
      const code = `P${floor === 'G' ? '0' : floor}${String(number).padStart(2, '0')}`
      rooms.push({ id: id++, code, name, kind, floor, x, y, w, h })
      x += w
      number++
    }
  }
  row(south, 0, 13)
  rooms.push({ id: id++, code: '', name: 'Corridor', kind: 'corridor', floor, x: 0, y: 13, w: BUILDING.width, h: 4 })
  row(north, 17, 13)
  return rooms
}

export const ROOMS: Room[] = FLOORS.flatMap((floor, i) => floorRooms(floor, i * 100 + 1))

export const KIND_COLOUR: Record<RoomKind, string> = {
  teaching: '#7aa6c2',
  lab: '#9b8ec4',
  study: '#7dbb8a',
  toilet: '#e2b55d',
  lift: '#d98a6a',
  stairs: '#c9a27a',
  corridor: '#e9edf1',
}

type Props = { code: string; name: string; kind: RoomKind; floor: string; colour: string; height: number; base: number; floorIndex: number }

// GeoJSON for rooms. `heightFor` decides how tall each room is in a variant.
export function roomsGeoJSON(
  heightFor: (room: Room) => { base: number; height: number },
  rooms: Room[] = ROOMS,
): GeoJSON.FeatureCollection<GeoJSON.Polygon, Props> {
  return {
    type: 'FeatureCollection',
    features: rooms.map((room) => {
      const { base, height } = heightFor(room)
      return {
        type: 'Feature',
        id: room.id,
        geometry: { type: 'Polygon', coordinates: [rect(room.x, room.y, room.w, room.h)] },
        properties: {
          code: room.code,
          name: room.name,
          kind: room.kind,
          floor: room.floor,
          colour: KIND_COLOUR[room.kind],
          height,
          base,
          floorIndex: FLOORS.indexOf(room.floor as FloorName),
        },
      }
    }),
  }
}

// Points at room centres, for code labels.
export function labelsGeoJSON(rooms: Room[] = ROOMS): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: 'FeatureCollection',
    features: rooms
      .filter((room) => room.code)
      .map((room) => ({
        type: 'Feature',
        id: room.id,
        geometry: { type: 'Point', coordinates: toLngLat(room.x + room.w / 2, room.y + room.h / 2) },
        properties: { code: room.code, floor: room.floor, kind: room.kind },
      })),
  }
}

// Thin wall strips around every room, for the cut-away look.
export function wallsGeoJSON(thickness = 0.25): GeoJSON.FeatureCollection<GeoJSON.Polygon> {
  const features: GeoJSON.Feature<GeoJSON.Polygon>[] = []
  for (const room of ROOMS) {
    if (room.kind === 'corridor') continue
    const { x, y, w, h } = room
    const strips: [number, number, number, number][] = [
      [x, y, w, thickness],
      [x, y + h - thickness, w, thickness],
      [x, y, thickness, h],
      [x + w - thickness, y, thickness, h],
    ]
    for (const [sx, sy, sw, sh] of strips) {
      // roomId lets a tap on a wall select the room the wall belongs to.
      features.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [rect(sx, sy, sw, sh)] }, properties: { floor: room.floor, roomId: room.id, kind: room.kind } })
    }
  }
  return { type: 'FeatureCollection', features }
}

export function slabGeoJSON(): GeoJSON.FeatureCollection<GeoJSON.Polygon> {
  return {
    type: 'FeatureCollection',
    features: FLOORS.map((floor) => ({
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [rect(-1, -1, BUILDING.width + 2, BUILDING.depth + 2)] },
      properties: { floor },
    })),
  }
}
