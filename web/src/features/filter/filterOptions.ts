// What the filter offers (#160), for the filter sheet and the home screen
// chips: room categories from the University's map data (#301), then the facility types
// students report. The two are kept apart, as they are different things.
import type { FacilityType } from '../../shared/types'
import type { IconName } from '../../shared/brand'
import { facilityTypeLabels } from '../../shared/placeLabels'
import { mapRoomCategoryIcons, mapRoomCategoryLabels, type MapRoomCategory } from '../../shared/placeEligibility'
import { FILTER_FACILITY_TYPES, FILTER_ROOM_CATEGORIES, toggled, type FilterChoice } from './filter'

/** Option identity includes its source; icon names can be shared across groups. */
export type FilterOption = { id: `room:${MapRoomCategory}` | `facility:${FacilityType}`; icon: IconName; label: string; chosen: (choice: FilterChoice) => boolean; toggle: (choice: FilterChoice) => FilterChoice }

const roomOptions: FilterOption[] = FILTER_ROOM_CATEGORIES.map((category) => ({
  id: `room:${category}`, icon: mapRoomCategoryIcons[category], label: mapRoomCategoryLabels[category],
  chosen: (choice) => choice.roomCategories.includes(category),
  toggle: (choice) => ({ ...choice, roomCategories: toggled(FILTER_ROOM_CATEGORIES, choice.roomCategories, category) }),
}))
const facilityOptions: FilterOption[] = FILTER_FACILITY_TYPES.map((type) => ({
  id: `facility:${type}`, icon: type, label: facilityTypeLabels[type],
  chosen: (choice) => choice.facilityTypes.includes(type),
  toggle: (choice) => ({ ...choice, facilityTypes: toggled(FILTER_FACILITY_TYPES, choice.facilityTypes, type) }),
}))

/** The filter's options in two groups, rooms first. */
export const FILTER_OPTION_GROUPS = [
  { key: 'rooms', title: 'Rooms on the University map', options: roomOptions },
  { key: 'facilities', title: 'Facilities students report', options: facilityOptions },
] as const

export const ALL_FILTER_OPTIONS: FilterOption[] = [...roomOptions, ...facilityOptions]
