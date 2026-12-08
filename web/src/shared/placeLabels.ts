import type { FacilityType, RoomKind } from './types'

export const facilityTypeLabels: Record<FacilityType, string> = {
  water: 'Water',
  microwave: 'Microwave',
  toilet: 'Toilet',
  study: 'Study space',
  other: 'Other facility',
}

export const roomKindLabels: Record<RoomKind, string> = {
  study: 'Study space',
  teaching: 'Teaching room',
  lab: 'Laboratory',
  toilet: 'Toilet',
  food: 'Food space',
  service: 'Service room',
  office: 'Office',
  lift: 'Lift',
  stairs: 'Stairs',
  other: 'Room',
}
