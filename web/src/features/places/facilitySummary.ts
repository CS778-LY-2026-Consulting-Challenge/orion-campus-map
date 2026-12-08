import type { Facility, FacilityType, Room } from '../../shared/types'
import { markerState, markerStateLabels } from '../../map/floor3d/facilityState'
import { isDemo } from './demoFacilities'

export function summarizeFacilities(facilities: Facility[], studyRooms: Room[] = []) {
  const real = facilities.filter((facility) => !isDemo(facility))
  const demo = facilities.filter(isDemo)
  const mappedStudyRooms = studyRooms.filter((room) => !real.some((facility) => facility.type === 'study' && facility.roomId === room.id))
  const categories = (['water', 'microwave', 'toilet', 'study', 'other'] satisfies FacilityType[]).map((type) => {
    const members = real.filter((facility) => facility.type === type)
    const rooms = type === 'study' ? mappedStudyRooms : []
    const ids = [...members.map((facility) => facility.id), ...rooms.map((room) => room.id)]
    const summary = (['working', 'not-working', 'unknown', 'absent'] as const)
      .map((state) => ({ state, count: members.filter((facility) => markerState(facility.state) === state).length + (state === 'unknown' ? rooms.length : 0) }))
      .filter(({ count }) => count > 0)
      .map(({ state, count }) => `${count} ${markerStateLabels[state].toLowerCase()}`).join(' · ')
    return { type, ids, members, count: ids.length, summary }
  }).filter(({ count }) => count > 0)
  return { real, demo, categories, total: real.length + mappedStudyRooms.length }
}

export function categoryIsHighlighted(ids: string[], highlightedIds: string[]) {
  const highlighted = new Set(highlightedIds)
  return ids.length > 0 && ids.every((id) => highlighted.has(id))
}
