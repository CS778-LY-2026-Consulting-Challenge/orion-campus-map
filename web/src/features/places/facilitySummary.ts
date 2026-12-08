import type { IconName } from '../../shared/brand'
import { isOpenStudySpace, isRestricted } from '../../shared/placeEligibility'
import { facilityTypeLabels, roomKindLabels } from '../../shared/placeLabels'
import { facilityTypeSchema, type Facility, type Room } from '../../shared/types'
import { facilityTypeIcons, markerState, markerStateLabels } from '../../map/floor3d/facilityState'
import { isDemo } from './demoFacilities'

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
  count: number
  summary: string
}

export function summarizeFacilities(facilities: Facility[]) {
  const real = facilities.filter((facility) => !isDemo(facility))
  const demo = facilities.filter(isDemo)
  const categories = facilityTypeSchema.options.map((type): SummaryCategory => {
    const members = real.filter((facility) => facility.type === type)
    const summary = (['working', 'not-working', 'unknown', 'absent'] as const)
      .map((state) => ({ state, count: members.filter((facility) => markerState(facility.state) === state).length }))
      .filter(({ count }) => count > 0)
      .map(({ state, count }) => `${count} ${markerStateLabels[state].toLowerCase()}`).join(' · ')
    return {
      key: type, group: 'facility', label: facilityTypeLabels[type], icon: facilityTypeIcons[type],
      ids: members.map((facility) => facility.id), members, count: members.length, summary,
    }
  }).filter(({ count }) => count > 0)
  return { real, demo, categories, total: real.length }
}

/** The rooms students look for, as the filter offers them: open study spaces and toilets the public can use. */
const MAP_ROOMS = [
  { kind: 'study', listed: isOpenStudySpace },
  { kind: 'toilet', listed: (room: Room) => room.kind === 'toilet' && !isRestricted(room) },
] as const

export function summarizeRooms(rooms: Room[]): SummaryCategory[] {
  return MAP_ROOMS.map(({ kind, listed }): SummaryCategory => {
    const matching = rooms.filter(listed)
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
