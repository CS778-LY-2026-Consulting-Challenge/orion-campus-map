import { newFacilitySchema, type BuildingData, type NewFacility } from '../../shared/types'

export class FacilityLocationError extends Error {}

export function validateFacility(building: BuildingData, input: unknown): NewFacility {
  const facility = newFacilitySchema.parse(input)
  if (!building.floors.some((floor) => floor.id === facility.floorId)) {
    throw new FacilityLocationError('Choose a location on a shown floor.')
  }
  const room = building.rooms.find((item) => item.id === facility.roomId && item.floorId === facility.floorId)
  if (facility.roomId !== null && !room) throw new FacilityLocationError('Choose a room on this floor.')
  return facility
}
