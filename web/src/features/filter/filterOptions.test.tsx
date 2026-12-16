import { expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { BuildingData, Facility } from '../../shared/types'
import { ALL_FILTER_OPTIONS } from './filterOptions'
import { NO_FILTER, filterPlaces } from './filter'
import { CategoryPicker } from './CategoryPicker'
import { FacilityTypeChips } from '../explore/FacilityTypeChips'
import { placed } from '../../test/placed'

const building: BuildingData = {
  building: { id: 'test', code: 'T1', name: 'Test hall', entranceFloorId: 'f1', shape: [] },
  floors: [{ id: 'f1', buildingId: 'test', name: '1', order: 0, shape: [] }],
  rooms: [{ id: 'r1', floorId: 'f1', code: null, name: 'Room', kind: 'service', toiletType: null, ...placed('service'), shape: null, point: [0, 0], details: null }],
}
const facilities: Facility[] = ['a', 'b', 'c'].map((id) => ({
  id, type: 'other', floorId: 'f1', roomId: null, point: [0, 0], name: 'Other facility', details: null,
  quantity: 1, version: 1, state: { faultyCount: null, condition: 'unknown', presence: 'unknown', updatedAt: null },
}))

it('keeps room and facility choices distinct in IDs, counts and toggles', () => {
  expect(new Set(ALL_FILTER_OPTIONS.map(({ id }) => id)).size).toBe(ALL_FILTER_OPTIONS.length)
  const room = ALL_FILTER_OPTIONS.find(({ id }) => id === 'room:services')!
  const facility = ALL_FILTER_OPTIONS.find(({ id }) => id === 'facility:other')!
  expect(filterPlaces(building, facilities, room.toggle(NO_FILTER))).toHaveLength(1)
  expect(filterPlaces(building, facilities, facility.toggle(NO_FILTER))).toHaveLength(3)
  const both = facility.toggle(room.toggle(NO_FILTER))
  expect(room.chosen(both)).toBe(true)
  expect(facility.chosen(both)).toBe(true)
  expect(room.toggle(both)).toMatchObject({ roomCategories: [], facilityTypes: ['other'] })
})

it('offers in the picker only what the results can list: nothing in a restricted room', () => {
  const staffRoom = { ...building.rooms[0], id: 'r2', name: 'Staff only print room' }
  const printer: Facility = { ...facilities[0], id: 'p', type: 'printer', roomId: staffRoom.id, name: 'Printer', quantity: 2 }
  const sheet = renderToStaticMarkup(<CategoryPicker floors={building.floors} rooms={[...building.rooms, staffRoom]} facilities={[...facilities, printer]}
    choice={NO_FILTER} onApply={() => {}} onCancel={() => {}} />)
  expect(sheet).not.toContain('data-option-id="facility:printer"')
  expect(sheet).toContain('aria-label="Other facility, 3 devices"')
})

it('renders independent counts in the picker and distinct choices on the home screen', () => {
  const sheet = renderToStaticMarkup(<CategoryPicker floors={building.floors} rooms={building.rooms} facilities={facilities}
    choice={NO_FILTER} onApply={() => {}} onCancel={() => {}} />)
  expect(sheet).toContain('aria-label="Student services, 1 room"')
  expect(sheet).toContain('aria-label="Other facility, 3 devices"')
  const chips = renderToStaticMarkup(<FacilityTypeChips filter={{ ...NO_FILTER, roomCategories: ['services'] }} onChange={() => {}} onAsk={() => {}} />)
  expect(chips).toMatch(/data-option-id="room:services" aria-pressed="true"/)
  expect(chips).toMatch(/data-option-id="facility:other" aria-pressed="false"/)
})
