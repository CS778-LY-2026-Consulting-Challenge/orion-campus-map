import { newFacilitySchema, type BuildingData, type NewFacility, type PickedLocation } from '../../shared/types'
import { canAddStudySpace } from '../../shared/placeEligibility'

export class FacilityLocationError extends Error {}

export function studyLocationAllowed(building: BuildingData, location: PickedLocation): boolean {
  return building.rooms.some((room) => room.id === location.roomId && room.floorId === location.floorId && canAddStudySpace(room))
}

export function validateFacility(building: BuildingData, input: unknown): NewFacility {
  const facility = newFacilitySchema.parse(input)
  if (!building.floors.some((floor) => floor.id === facility.floorId)) {
    throw new FacilityLocationError('Choose a location on a shown floor.')
  }
  const room = building.rooms.find((item) => item.id === facility.roomId && item.floorId === facility.floorId)
  if (facility.roomId !== null && !room) throw new FacilityLocationError('Choose a room on this floor.')
  if (facility.type === 'study' && (!room || !canAddStudySpace(room))) {
    throw new FacilityLocationError('Choose a designated study room. Prayer, community and disability resource rooms cannot be listed as study spaces.')
  }
  return facility
}
