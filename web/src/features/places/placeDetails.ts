import type { BuildingData, Facility, Floor, MapSelection, Room } from '../../shared/types'

export type PlaceDetails = { floor: Floor } & (
  | { kind: 'room'; item: Room }
  | { kind: 'facility'; item: Facility; room: Room | null }
)

/** Null when the place is no longer there, such as a facility the team removed with undo (#151) while its card was open. */
export function resolvePlaceDetails(
  selection: NonNullable<MapSelection>,
  { floors, rooms }: BuildingData,
  facilities: Facility[],
): PlaceDetails | null {
  const place = selection.kind === 'room'
    ? { kind: selection.kind, item: rooms.find((room) => room.id === selection.id) }
    : { kind: selection.kind, item: facilities.find((facility) => facility.id === selection.id) }
  if (!place.item) return null

  const { floorId } = place.item
  const floor = floors.find((item) => item.id === floorId)
  if (!floor) throw new Error(`Selected place floor ${floorId} is missing from the building`)

  if (place.kind === 'room') return { kind: place.kind, item: place.item, floor }
  const { roomId } = place.item
  const room = roomId === null ? null : rooms.find((item) => item.id === roomId) ?? null
  return { kind: place.kind, item: place.item, floor, room }
}
