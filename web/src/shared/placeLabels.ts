import type { FacilityType, RoomKind } from './types'

export const facilityTypeLabels: Record<FacilityType, string> = {
  microwave: 'Microwave',
  printer: 'Printer',
  vending: 'Vending machine',
  water: 'Water',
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
