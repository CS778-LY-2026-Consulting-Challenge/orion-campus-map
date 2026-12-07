// Filter by facility types (#99, #160). A result is a place (a room, or a
// facility outside any room) that has ANY of the chosen types. Each result says
// which chosen types it has, and places that have all of them come first. The
// same results drive the list, the count on the button and the floor counts
// (decided in #94).
import { roomKindLabels } from '../../shared/placeLabels'
import type { BuildingData, Facility, FacilityState, FacilityType, Room, RoomKind } from '../../shared/types'

/** The types the filter offers, in the order it shows them. */
export const FILTER_TYPES: FacilityType[] = ['study', 'microwave', 'water', 'toilet']

/**
 * One state per facility on the map and in the results (#94): Absent shows as
 * Not there, whatever the last condition was; otherwise the condition shows.
 */
export type ShownState = FacilityState['condition'] | 'absent'

export function shownState(state: FacilityState): ShownState {
  return state.presence === 'absent' ? 'absent' : state.condition
}

/** One chosen type a place has. A room counted by its own kind has no state. */
export type TypeMatch = { type: FacilityType; facilityIds: string[]; state: ShownState | null }

export type PlaceResult = {
  key: string
  floorId: string
  roomId: string | null
  /** The facility to open when the place is not a room. */
  facilityId: string | null
  name: string
  code: string | null
  matches: TypeMatch[]
  /** The place has every chosen type. */
  hasAll: boolean
}

export type FilterChoice = { types: FacilityType[]; onlyWorking: boolean }

/** Room kinds that count as a facility type in their own right. */
const ROOM_TYPES: Partial<Record<RoomKind, FacilityType>> = { study: 'study', toilet: 'toilet' }

/**
 * Rooms the public cannot use, from words in their name or details. They are
 * never offered as study spaces or toilets (#160).
 */
const RESTRICTED = /\b(restricted|staff only|staff use|authori[sz]ed|no public access|postgrad(uate)?|key access)\b/i

export function isRestricted(room: Room) {
  return RESTRICTED.test(`${room.name} ${room.details ?? ''}`)
}

/**
 * The preview record that stands in until #133 brings verified facilities. It
 * stays on the map with its "(demo)" name, but a filter result must not suggest
 * a real facility, so it is left out.
 */
export function isDemo(facility: Facility) {
  return facility.id.startsWith('demo-')
}

/** Names the map source gives spaces it has no real name for. */
const PLACEHOLDER_NAME = /^(unclassified|nonasgn|non-assignable|unassigned)\b/i

export function placeName(room: Room) {
  const name = room.name.trim()
  return name && name !== room.code && !PLACEHOLDER_NAME.test(name) ? name : roomKindLabels[room.kind]
}

/** The best state among a type's facilities: one that works beats one that does not, and both beat Unknown. */
function bestState(facilities: Facility[]): ShownState {
  const states = facilities.map((f) => shownState(f.state))
  for (const s of ['working', 'not-working', 'unknown'] as const) if (states.includes(s)) return s
  return 'absent'
}

export function filterPlaces(building: BuildingData, facilities: Facility[], { types, onlyWorking }: FilterChoice): PlaceResult[] {
  if (types.length === 0) return []
  const chosen = new Set(types)
  // Hidden floors (#77) are not in the building data; anything on them never shows.
  const floorOrder = new Map(building.floors.map((f) => [f.id, f.order]))
  const rooms = new Map(building.rooms.map((r) => [r.id, r]))

  type Draft = Omit<PlaceResult, 'matches' | 'hasAll'> & { byType: Map<FacilityType, Facility[]> }
  const places = new Map<string, Draft>()
  const roomPlace = (room: Room): Draft => {
    const key = `room:${room.id}`
    const draft = places.get(key) ?? { key, floorId: room.floorId, roomId: room.id, facilityId: null, name: placeName(room), code: room.code, byType: new Map() }
    places.set(key, draft)
    return draft
  }

  for (const f of facilities) {
    if (!chosen.has(f.type) || !floorOrder.has(f.floorId) || isDemo(f)) continue
    if (onlyWorking && shownState(f.state) !== 'working') continue
    const room = f.roomId === null ? undefined : rooms.get(f.roomId)
    if (room && isRestricted(room)) continue
    const draft = room ? roomPlace(room) : { key: `facility:${f.id}`, floorId: f.floorId, roomId: null, facilityId: f.id, name: f.name, code: null, byType: new Map() }
    places.set(draft.key, draft)
    draft.byType.set(f.type, [...(draft.byType.get(f.type) ?? []), f])
  }

  // A study room or toilet counts as that type even with no facility recorded
  // in it. It has no reported state, so "only working" leaves it out.
  if (!onlyWorking) {
    for (const room of building.rooms) {
      const type = ROOM_TYPES[room.kind]
      if (!type || !chosen.has(type) || !floorOrder.has(room.floorId) || isRestricted(room)) continue
      const draft = roomPlace(room)
      if (!draft.byType.has(type)) draft.byType.set(type, [])
    }
  }

  return [...places.values()]
    .map(({ byType, ...place }): PlaceResult => {
      const matches = types.filter((t) => byType.has(t)).map((type): TypeMatch => {
        const list = byType.get(type) ?? []
        return { type, facilityIds: list.map((f) => f.id), state: list.length ? bestState(list) : null }
      })
      return { ...place, matches, hasAll: matches.length === types.length }
    })
    .sort((a, b) => Number(b.hasAll) - Number(a.hasAll)
      || (floorOrder.get(a.floorId) ?? 0) - (floorOrder.get(b.floorId) ?? 0)
      || a.name.localeCompare(b.name))
}

/** How many results each floor has, by floor ID. */
export function countByFloor(results: PlaceResult[]) {
  const counts: Record<string, number> = {}
  for (const r of results) counts[r.floorId] = (counts[r.floorId] ?? 0) + 1
  return counts
}

/** The rooms in the results, to highlight on the 3D floor. */
export function matchedRoomIds(results: PlaceResult[]) {
  return results.flatMap((r) => (r.roomId === null ? [] : [r.roomId]))
}

/** The facilities behind the results, to highlight on the 3D floor. */
export function matchedFacilityIds(results: PlaceResult[]) {
  return results.flatMap((r) => r.matches.flatMap((m) => m.facilityIds))
}
