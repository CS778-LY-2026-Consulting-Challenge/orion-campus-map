import type { BuildingData, Facility, Floor, MapSelection, Room } from '../../shared/types'

export type PlaceDetails = { floor: Floor } & (
  | { kind: 'room'; item: Room }
  | { kind: 'facility'; item: Facility; room: Room | null }
)

export function resolvePlaceDetails(
  selection: NonNullable<MapSelection>,
  { floors, rooms }: BuildingData,
  facilities: Facility[],
): PlaceDetails {
  const place = selection.kind === 'room'
    ? { kind: selection.kind, item: rooms.find((room) => room.id === selection.id) }
    : { kind: selection.kind, item: facilities.find((facility) => facility.id === selection.id) }
  if (!place.item) throw new Error(`Selected ${selection.kind} ${selection.id} is missing from the building`)

  const { floorId } = place.item
  const floor = floors.find((item) => item.id === floorId)
  if (!floor) throw new Error(`Selected place floor ${floorId} is missing from the building`)

  if (place.kind === 'room') return { kind: place.kind, item: place.item, floor }
  const { roomId } = place.item
  const room = roomId === null ? null : rooms.find((item) => item.id === roomId)
  if (room === undefined) throw new Error(`Facility room ${roomId} is missing from the building`)
  return { kind: place.kind, item: place.item, floor, room }
}
