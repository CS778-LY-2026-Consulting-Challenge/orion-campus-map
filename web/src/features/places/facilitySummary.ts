import type { IconName } from '../../shared/brand'
import { isListedMapRoom, MAP_ROOM_KINDS } from '../../shared/placeEligibility'
import { facilityTypeLabels, roomKindLabels } from '../../shared/placeLabels'
import { facilityTypeSchema, type Facility, type Room } from '../../shared/types'
import { facilityTypeIcons, markerState, markerStateLabels, type MarkerState } from '../../map/floor3d/facilityState'

/**
 * One row of a building or floor summary: one type of Added facility, or one
 * kind of room from the University's map data. Rooms are not facilities and
 * have no reported state, so they are summarised apart.
 */
export type SummaryCategory = {
  key: string
  group: 'room' | 'facility'
  label: string
  icon: IconName
  /** The rooms or facilities to highlight on the map. */
  ids: string[]
  /** The facilities in the row; none for a row of rooms. */
  members: Facility[]
  /** How many rooms, or how many facilities: a group of eight microwaves counts eight. */
  count: number
  summary: string
}

/**
 * How many of a facility or group the latest report puts in one state. In a
 * group with some not working, the rest are not known to work, so they count
 * as unknown. A record from before groups has no count and is one facility.
 */
function unitsIn({ quantity, state }: Facility, wanted: MarkerState): number {
  const shown = markerState(state)
  if (shown !== 'not-working') return shown === wanted ? quantity : 0
  const faulty = state.faultyCount ?? quantity
  return wanted === 'not-working' ? faulty : wanted === 'unknown' ? quantity - faulty : 0
}

const units = (facilities: Facility[]) => facilities.reduce((sum, facility) => sum + facility.quantity, 0)

export function summarizeFacilities(facilities: Facility[]) {
  const categories = facilityTypeSchema.options.map((type): SummaryCategory => {
    const members = facilities.filter((facility) => facility.type === type)
    const summary = (['working', 'not-working', 'unknown', 'absent'] as const)
      .map((state) => ({ state, count: members.reduce((sum, facility) => sum + unitsIn(facility, state), 0) }))
      .filter(({ count }) => count > 0)
      .map(({ state, count }) => `${count} ${markerStateLabels[state].toLowerCase()}`).join(' · ')
    return {
      key: type, group: 'facility', label: facilityTypeLabels[type], icon: facilityTypeIcons[type],
      ids: members.map((facility) => facility.id), members, count: units(members), summary,
    }
  }).filter(({ count }) => count > 0)
  return { categories, total: units(facilities) }
}

export function summarizeRooms(rooms: Room[]): SummaryCategory[] {
  return MAP_ROOM_KINDS.map((kind): SummaryCategory => {
    const matching = rooms.filter((room) => room.kind === kind && isListedMapRoom(room))
    return {
      key: kind, group: 'room', label: roomKindLabels[kind], icon: kind,
      ids: matching.map((room) => room.id), members: [], count: matching.length, summary: 'From the University map',
    }
  }).filter(({ count }) => count > 0)
}

export function categoryIsHighlighted(ids: string[], highlightedIds: string[]) {
  const highlighted = new Set(highlightedIds)
  return ids.length > 0 && ids.every((id) => highlighted.has(id))
}
