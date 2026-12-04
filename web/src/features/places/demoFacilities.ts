import type { BuildingData, Facility } from '../../shared/types'

// #133 replaces this preview record with validated seed facilities.
export function demoFacilitiesFor(building: BuildingData): Facility[] {
  const room = building.rooms.find((item) => item.floorId === building.building.entranceFloorId)
  if (!room) return []

  return [{
    id: `demo-water-${room.id}`,
    type: 'water',
    floorId: room.floorId,
    roomId: room.id,
    point: room.point,
    name: 'Example bottle refill (demo)',
    details: 'Sample card data only. This facility has not been verified.',
    state: { condition: 'unknown', presence: 'unknown', updatedAt: null },
  }]
}
