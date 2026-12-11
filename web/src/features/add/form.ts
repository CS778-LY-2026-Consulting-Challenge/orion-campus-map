import type { ZodError } from 'zod'
import { MAX_QUANTITY, newFacilitySchema, type BuildingData, type Facility, type InitialState, type NewFacility } from '../../shared/types'

export class FacilityLocationError extends Error {}

/** Explain the refused field using the usage choice actually being submitted. */
export function facilityProblem(error: ZodError, initialState: InitialState): string {
  const field = error.issues[0]?.path.join('.')
  if (field === 'quantity') return `Enter how many there are: a whole number from 1 to ${MAX_QUANTITY}.`
  if (field?.startsWith('initialState')) return initialState.condition === 'partial'
    ? 'Enter how many work: a whole number from 1 to one less than the total.'
    : 'Enter how many are not working: from 1 to the total.'
  return 'Give this facility a name of 1–60 characters.'
}

export function validateFacility(building: BuildingData, input: unknown): NewFacility {
  const facility = newFacilitySchema.parse(input)
  if (!building.floors.some((floor) => floor.id === facility.floorId)) {
    throw new FacilityLocationError('Choose a location on a shown floor.')
  }
  const room = building.rooms.find((item) => item.id === facility.roomId && item.floorId === facility.floorId)
  if (facility.roomId !== null && !room) throw new FacilityLocationError('Choose a room on this floor.')
  return facility
}

/**
 * Names already given to Other facilities in the building, to suggest when
 * naming one (#261), so one thing is not called "Charger" here and
 * "Charging point" there. Spellings that differ only in case count once.
 */
export function otherFacilityNames(facilities: Facility[]): string[] {
  const names = new Map<string, string>()
  for (const facility of facilities) {
    if (facility.type !== 'other') continue
    const key = facility.name.toLocaleLowerCase()
    if (!names.has(key)) names.set(key, facility.name)
  }
  return [...names.values()].sort((a, b) => a.localeCompare(b))
}
