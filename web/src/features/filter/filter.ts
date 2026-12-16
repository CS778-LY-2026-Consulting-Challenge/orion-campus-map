// Filter places (#99, #160). Two kinds of thing can be chosen: room categories
// from the University's map data (study spaces and the agreed browse groups, #301) and the types of Added
// facilities that students report on (microwaves, printers and so on). A result is a
// place (a room, or a facility outside any room) that has ANY of the choices.
// Each result says which it has, and places that have all of them come first.
// The same results drive the list, the count on the button and the floor
// counts (decided in #94).
import { isRestricted, mapRoomCategories, MAP_ROOM_CATEGORIES, type MapRoomCategory } from '../../shared/placeEligibility'
import { placeSubtypeLabel } from '../../shared/placeCategories'
import { roomKindLabels } from '../../shared/placeLabels'
import { facilityTypeSchema, type BuildingData, type Facility, type FacilityState, type FacilityType, type Room } from '../../shared/types'

/** The room categories the filter offers, in the order it shows them. */
export const FILTER_ROOM_CATEGORIES = MAP_ROOM_CATEGORIES

/** The facility types the filter offers, in the order it shows them: every Added facility type. */
export const FILTER_FACILITY_TYPES: readonly FacilityType[] = facilityTypeSchema.options

/**
 * One state per facility on the map and in the results (#94): Absent shows as
 * Not there, whatever the last condition was; otherwise the condition shows.
 */
export type ShownState = FacilityState['condition'] | 'absent'

export function shownState(state: FacilityState): ShownState {
  return state.presence === 'absent' ? 'absent' : state.condition
}

/** One chosen facility type a place has. */
export type FacilityMatch = { type: FacilityType; facilityIds: string[]; state: ShownState }

export type PlaceResult = {
  key: string
  floorId: string
  roomId: string | null
  /** The facility to open when the place is not a room. */
  facilityId: string | null
  name: string
  code: string | null
  /** The first chosen room category this place is in, from the map data. It has no reported state. */
  roomCategory: MapRoomCategory | null
  /** The chosen facility types reported here. */
  facilities: FacilityMatch[]
  /** The place has every choice. */
  hasAll: boolean
}

/** "Only working" applies to facilities; rooms have no reported state, so they always show. */
export type FilterChoice = { roomCategories: MapRoomCategory[]; facilityTypes: FacilityType[]; onlyWorking: boolean }

export const NO_FILTER: FilterChoice = { roomCategories: [], facilityTypes: [], onlyWorking: false }

export function chosenCount(choice: FilterChoice) {
  return choice.roomCategories.length + choice.facilityTypes.length
}

/** Adds or removes one choice, keeping the order the filter shows them in. */
export function toggled<T>(order: readonly T[], chosen: readonly T[], item: T): T[] {
  return chosen.includes(item) ? chosen.filter((c) => c !== item) : order.filter((o) => o === item || chosen.includes(o))
}

/** Names the map source gives spaces it has no real name for. */
const PLACEHOLDER_NAME = /^(unclassified|nonasgn|non-assignable|unassigned)\b/i

export function placeName(room: Room) {
  const name = room.name.trim()
  if (name && name !== room.code && !PLACEHOLDER_NAME.test(name)) return name
  return room.place ? placeSubtypeLabel(room.place.subtype) : roomKindLabels[room.kind]
}

/** The best state among a type's facilities: one that works beats one that does not, and both beat Unknown. */
function bestState(facilities: Facility[]): ShownState {
  const states = facilities.map((f) => shownState(f.state))
  for (const s of ['working', 'partial', 'not-working', 'unknown'] as const) if (states.includes(s)) return s
  return 'absent'
}

export function hasWorkingUnits(facility: Facility): boolean {
  return ['working', 'partial'].includes(shownState(facility.state))
}

/**
 * The facilities any list may show: none in a restricted room (#160), and none on
 * a hidden floor (#77). Hidden floors are left out of the building data, so a
 * floor missing from `floors` is hidden. With no floors yet, while the building
 * data loads, no floor is ruled out: additions are only taken on shown floors.
 */
export function listedFacilities(building: Pick<BuildingData, 'floors' | 'rooms'>, facilities: Facility[]): Facility[] {
  const floors = new Set(building.floors.map((f) => f.id))
  const rooms = new Map(building.rooms.map((r) => [r.id, r]))
  return facilities.filter((f) => {
    if (floors.size > 0 && !floors.has(f.floorId)) return false
    const room = f.roomId === null ? undefined : rooms.get(f.roomId)
    return !(room && isRestricted(room))
  })
}

export function filterPlaces(building: Pick<BuildingData, 'floors' | 'rooms'>, facilities: Facility[], choice: FilterChoice): PlaceResult[] {
  const { roomCategories, facilityTypes, onlyWorking } = choice
  const wanted = chosenCount(choice)
  if (wanted === 0) return []
  const chosenTypes = new Set(facilityTypes)
  // Hidden floors (#77) are not in the building data; anything on them never shows.
  const floorOrder = new Map(building.floors.map((f) => [f.id, f.order]))
  const rooms = new Map(building.rooms.map((r) => [r.id, r]))

  type Draft = Omit<PlaceResult, 'facilities' | 'hasAll'> & { byType: Map<FacilityType, Facility[]> }
  const places = new Map<string, Draft>()
  const roomPlace = (room: Room): Draft => {
    const key = `room:${room.id}`
    const draft = places.get(key) ?? { key, floorId: room.floorId, roomId: room.id, facilityId: null, name: placeName(room), code: room.code, roomCategory: null, byType: new Map() }
    places.set(key, draft)
    return draft
  }

  for (const f of listedFacilities(building, facilities)) {
    if (!chosenTypes.has(f.type)) continue
    if (onlyWorking && !hasWorkingUnits(f)) continue
    const room = f.roomId === null ? undefined : rooms.get(f.roomId)
    const draft = room ? roomPlace(room) : { key: `facility:${f.id}`, floorId: f.floorId, roomId: null, facilityId: f.id, name: f.name, code: null, roomCategory: null, byType: new Map() }
    places.set(draft.key, draft)
    draft.byType.set(f.type, [...(draft.byType.get(f.type) ?? []), f])
  }

  for (const room of building.rooms) {
    if (!floorOrder.has(room.floorId)) continue
    const category = roomCategories.find((c) => mapRoomCategories(room).includes(c))
    if (category) roomPlace(room).roomCategory = category
  }

  return [...places.values()]
    .map(({ byType, ...place }): PlaceResult => {
      const matches = facilityTypes.flatMap((type): FacilityMatch[] => {
        const list = byType.get(type)
        return list ? [{ type, facilityIds: list.map((f) => f.id), state: bestState(list) }] : []
      })
      return { ...place, facilities: matches, hasAll: matches.length + (place.roomCategory ? 1 : 0) === wanted }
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
  return results.flatMap((r) => r.facilities.flatMap((m) => m.facilityIds))
}
