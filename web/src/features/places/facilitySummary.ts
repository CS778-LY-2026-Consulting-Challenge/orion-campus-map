import type { IconName } from '../../shared/brand'
import { mapRoomCategories, mapRoomCategoryIcons, mapRoomCategoryLabels, MAP_ROOM_CATEGORIES } from '../../shared/placeEligibility'
import { facilityTypeLabels } from '../../shared/placeLabels'
import { facilityTypeSchema, type Facility, type Room } from '../../shared/types'
import { facilityTypeIcons, markerStateLabels, type MarkerState } from '../../map/floor3d/facilityState'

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
  if (state.presence === 'absent') return wanted === 'absent' ? quantity : 0
  const working = state.condition === 'working' ? quantity : state.condition === 'partial' ? state.workingCount ?? 0 : 0
  const faulty = state.condition === 'not-working' ? state.faultyCount ?? quantity : state.condition === 'partial' ? state.faultyCount ?? 0 : 0
  return wanted === 'working' ? working : wanted === 'not-working' ? faulty : wanted === 'unknown' ? quantity - working - faulty : 0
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
  return MAP_ROOM_CATEGORIES.map((category): SummaryCategory => {
    const matching = rooms.filter((room) => mapRoomCategories(room).includes(category))
    return {
      key: category, group: 'room', label: mapRoomCategoryLabels[category], icon: mapRoomCategoryIcons[category],
      ids: matching.map((room) => room.id), members: [], count: matching.length, summary: 'From the University map',
    }
  }).filter(({ count }) => count > 0)
}

export function categoryIsHighlighted(ids: string[], highlightedIds: string[]) {
  const highlighted = new Set(highlightedIds)
  return ids.length > 0 && ids.every((id) => highlighted.has(id))
}
