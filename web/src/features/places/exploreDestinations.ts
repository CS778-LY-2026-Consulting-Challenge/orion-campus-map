import type { Facility, MapSelection, Room } from '../../shared/types'
import { summarizeFacilities, summarizeRooms, type SummaryCategory } from './facilitySummary'
import { filterPlaces, hasWorkingUnits, type FilterChoice } from '../filter/filter'
import type { Floor } from '../../shared/types'

export type ExploreLocation = { key: string; floorId: string; room: Room | undefined; members: Facility[]; selection: NonNullable<MapSelection>; hasAll?: boolean }
export type ExploreCategory = SummaryCategory & { locations: ExploreLocation[] }

/** Count destinations, not devices: eight microwaves in one room are one location. */
export function exploreCategories(facilities: Facility[], rooms: Room[]): ExploreCategory[] {
  const categories = [...summarizeFacilities(facilities).categories, ...summarizeRooms(rooms)]
  const priority = ['microwave', 'printer', 'water', 'toilet', 'study', 'vending', 'food', 'other']
  return categories.map(category => {
    const locations = new Map<string, ExploreLocation>()
    if (category.group === 'facility') {
      for (const facility of category.members) {
        const room = rooms.find(room => room.id === facility.roomId)
        const key = room?.id ?? facility.id
        const existing = locations.get(key)
        if (existing) {
          existing.members.push(facility)
          existing.selection = { kind: 'room', id: key }
        } else locations.set(key, { key, floorId: facility.floorId, room, members: [facility], selection: { kind: 'facility', id: facility.id } })
      }
    } else {
      for (const room of rooms.filter(room => category.ids.includes(room.id))) {
        locations.set(room.id, { key: room.id, floorId: room.floorId, room, members: [], selection: { kind: 'room', id: room.id } })
      }
    }
    return { ...category, locations: [...locations.values()] }
  }).sort((a, b) => {
    const rank = (key: string) => priority.includes(key) ? priority.indexOf(key) : priority.length
    return rank(a.key) - rank(b.key)
  })
}

/** Recorded inventory is distinct from destinations and does not claim availability. */
export function recordedCountLabel(category: ExploreCategory): string {
  const count = category.count
  const unit = category.key === 'water' || (category.group === 'room' && ['lift', 'stairs'].includes(category.key))
    ? 'point' : category.group === 'room' ? 'room' : 'device'
  return `${count} ${unit}${count === 1 ? '' : 's'}`
}

/** Availability narrows destinations without changing the recorded inventory. */
export function availableCategory(category: ExploreCategory, rooms: Room[]): ExploreCategory {
  const members = category.members.filter(hasWorkingUnits)
  return exploreCategories(members, rooms).find(item => item.group === 'facility' && item.key === category.key)
    ?? { ...category, ids: [], members: [], locations: [], count: 0 }
}

/** Combined choices use the same destinations surface as a single category. */
export function combinedCategory(facilities: Facility[], rooms: Room[], floors: Floor[], choice: FilterChoice): ExploreCategory {
  const matches = filterPlaces({ rooms, floors }, facilities, choice)
  const locations = matches.map(match => {
    const ids = new Set(match.facilities.flatMap(item => item.facilityIds))
    const members = facilities.filter(item => ids.has(item.id))
    const room = rooms.find(item => item.id === match.roomId)
    const selection: NonNullable<MapSelection> = room
      ? { kind: 'room', id: room.id }
      : { kind: 'facility', id: match.facilityId! }
    return { key: match.key, floorId: match.floorId, room, members, selection, hasAll: match.hasAll }
  })
  return {
    key: 'combined', group: 'facility', label: 'Combined search', icon: 'filter',
    ids: [...new Set(matches.flatMap(match => [...(match.roomId ? [match.roomId] : []), ...match.facilities.flatMap(item => item.facilityIds)]))],
    members: locations.flatMap(location => location.members), count: matches.length, summary: '', locations,
  }
}

/** Merge review tasks in one room, regardless of equipment category. */
export function reviewCategory(facilities: Facility[], rooms: Room[]): ExploreCategory {
  const destinations = new Map<string, ExploreLocation>()
  for (const category of exploreCategories(facilities, rooms).filter(category => category.group === 'facility')) {
    for (const location of category.locations) {
      const existing = destinations.get(location.key)
      if (existing) {
        existing.members.push(...location.members)
        existing.selection = { kind: 'room', id: location.room!.id }
      } else destinations.set(location.key, { ...location, members: [...location.members] })
    }
  }
  return { key: 'needs-check', group: 'facility', label: 'Needs a fresh check', icon: 'contribute', ids: facilities.map(facility => facility.id), members: facilities, count: destinations.size, summary: '', locations: [...destinations.values()] }
}
