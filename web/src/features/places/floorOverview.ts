import type { Room } from '../../shared/types'
import { mapRoomCategories, mapRoomCategoryLabels, type MapRoomCategory } from '../../shared/placeEligibility'

/** Describe only room uses present in the loaded map, not assumed services or availability. */
export function floorOverview(rooms: Room[]): string {
  const counts = new Map<MapRoomCategory, number>()
  for (const room of rooms) for (const category of mapRoomCategories(room)) counts.set(category, (counts.get(category) ?? 0) + 1)
  const uses = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([category]) => mapRoomCategoryLabels[category].toLowerCase())
  return uses.length ? `Mapped here: ${uses.join(', ')}.` : 'Explore the rooms and recorded facilities on this floor.'
}
