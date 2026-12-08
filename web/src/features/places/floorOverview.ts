import type { Room } from '../../shared/types'
import { canAddStudySpace } from '../../shared/placeEligibility'

/** Describe only room uses present in the loaded map, not assumed services or availability. */
export function floorOverview(rooms: Room[]): string {
  const labels: Partial<Record<Room['kind'], string>> = {
    study: 'study areas', teaching: 'teaching rooms', lab: 'laboratories',
    food: 'food spaces', service: 'service rooms', office: 'offices',
  }
  const counts = new Map<string, number>()
  for (const room of rooms) {
    if (room.kind === 'study' && !canAddStudySpace(room)) continue
    const label = labels[room.kind]
    if (label) counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  const uses = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([label]) => label)
  return uses.length ? `Mapped here: ${uses.join(', ')}.` : 'Explore the rooms and recorded facilities on this floor.'
}
