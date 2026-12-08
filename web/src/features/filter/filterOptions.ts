// What the filter offers (#160), for the filter sheet and the home screen
// chips: room kinds from the University's map data, then the facility types
// students report. The two are kept apart, as they are different things.
import type { IconName } from '../../shared/brand'
import { facilityTypeLabels, roomKindLabels } from '../../shared/placeLabels'
import { FILTER_FACILITY_TYPES, FILTER_ROOM_KINDS, toggled, type FilterChoice } from './filter'

/** One thing that can be chosen: a room kind or a facility type. Their names never clash, so the name is the key. */
export type FilterOption = { key: IconName; label: string; chosen: (choice: FilterChoice) => boolean; toggle: (choice: FilterChoice) => FilterChoice }

const roomOptions: FilterOption[] = FILTER_ROOM_KINDS.map((kind) => ({
  key: kind, label: roomKindLabels[kind],
  chosen: (choice) => choice.roomKinds.includes(kind),
  toggle: (choice) => ({ ...choice, roomKinds: toggled(FILTER_ROOM_KINDS, choice.roomKinds, kind) }),
}))
const facilityOptions: FilterOption[] = FILTER_FACILITY_TYPES.map((type) => ({
  key: type, label: facilityTypeLabels[type],
  chosen: (choice) => choice.facilityTypes.includes(type),
  toggle: (choice) => ({ ...choice, facilityTypes: toggled(FILTER_FACILITY_TYPES, choice.facilityTypes, type) }),
}))

/** The filter's options in two groups, rooms first. */
export const FILTER_OPTION_GROUPS = [
  { key: 'rooms', title: 'Rooms on the University map', options: roomOptions },
  { key: 'facilities', title: 'Facilities students report', options: facilityOptions },
] as const

export const ALL_FILTER_OPTIONS: FilterOption[] = [...roomOptions, ...facilityOptions]
