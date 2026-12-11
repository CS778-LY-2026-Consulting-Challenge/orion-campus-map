// How a picked location reads in the add sheet (#168).
import type { BuildingData, Facility, FacilityType, PickedLocation } from '../../shared/types'
import { canonicalFacilityType } from '../../shared/facilityType'
import { placeName } from '../filter/filter'

/** "Floor 2 · Study commons (315-231)", or open floor when no room is under the pin. */
export function describeLocation(building: BuildingData, { floorId, roomId }: PickedLocation) {
  const floor = building.floors.find((f) => f.id === floorId)
  const room = roomId === null ? undefined : building.rooms.find((r) => r.id === roomId)
  const where = room ? `${placeName(room)}${room.code ? ` (${room.code})` : ''}` : 'Open floor area'
  return `Floor ${floor?.name ?? '?'} · ${where}`
}

/** Records of the same kind already at this spot: same type (and name, for Other), floor, and room, or within 4 metres outside rooms. */
export function relatedRecords(facilities: Facility[], location: PickedLocation, type: FacilityType, name: string) {
  const canonical = canonicalFacilityType(type, name)
  return facilities.filter((item) =>
    item.type === canonical
    && (canonical !== 'other' || item.name.trim().toLowerCase() === name.trim().toLowerCase())
    && item.floorId === location.floorId
    && (location.roomId !== null
      ? item.roomId === location.roomId
      : Math.hypot((item.point[0] - location.point[0]) * Math.cos(location.point[1] * Math.PI / 180), item.point[1] - location.point[1]) * 111_320 < 4))
}

/**
 * Whether a key press in a picking sheet is for the 3D map: Enter away from a
 * control places the pin in the middle of the view.
 */
export function placesPin(event: { key: string; target: EventTarget | null }) {
  const target = event.target as Element | null
  return event.key === 'Enter' && !target?.closest('button, input, select, textarea, a, summary')
}
