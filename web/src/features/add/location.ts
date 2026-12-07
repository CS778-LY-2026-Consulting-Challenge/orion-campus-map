// How a picked location reads in the add sheet (#168).
import type { BuildingData, PickedLocation } from '../../shared/types'
import { placeName } from '../filter/filter'

/** "Floor 2 · Study commons (315-231)", or open floor when no room is under the pin. */
export function describeLocation(building: BuildingData, { floorId, roomId }: PickedLocation) {
  const floor = building.floors.find((f) => f.id === floorId)
  const room = roomId === null ? undefined : building.rooms.find((r) => r.id === roomId)
  const where = room ? `${placeName(room)}${room.code ? ` (${room.code})` : ''}` : 'Open floor area'
  return `Floor ${floor?.name ?? '?'} · ${where}`
}
