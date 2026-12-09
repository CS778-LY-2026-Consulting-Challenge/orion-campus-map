import type { Facility, MapSelection, Room } from '../../shared/types'
import { summarizeFacilities, summarizeRooms, type SummaryCategory } from './facilitySummary'

export type ExploreLocation = { key: string; floorId: string; room: Room | undefined; members: Facility[]; selection: NonNullable<MapSelection> }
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
