import { expect, it } from 'vitest'
import { addFacilityFlow, type AddFacilityFlow } from './useAddFacilityFlow'

const location = { floorId: 'test-0', roomId: null, point: [0, 0] as [number, number] }
const opened = (): AddFacilityFlow => addFacilityFlow({ phase: 'closed' }, { type: 'start', entry: 'offer', location })

it('keeps both entry paths in one flow and clears all transient state when closed', () => {
  expect(opened()).toMatchObject({ phase: 'open', entry: 'offer', location, locked: false })
  const closed = addFacilityFlow(opened(), { type: 'close' })
  expect(closed).toEqual({ phase: 'closed' })
  expect(addFacilityFlow(closed, { type: 'start', entry: 'types', location: null })).toEqual({ phase: 'open', entry: 'types', location: null, type: null, locked: false })
})
it('keeps type and position immutable while a save or uncertain retry is locked', () => {
  const chosen = addFacilityFlow(opened(), { type: 'chooseType', facilityType: 'water' })
  const locked = addFacilityFlow(chosen, { type: 'lock', locked: true })
  expect(addFacilityFlow(locked, { type: 'pick', location: null })).toBe(locked)
  expect(addFacilityFlow(locked, { type: 'chooseType', facilityType: 'printer' })).toBe(locked)
  expect(addFacilityFlow(addFacilityFlow(locked, { type: 'lock', locked: false }), { type: 'pick', location: null })).toMatchObject({ phase: 'open', type: 'water', location: null })
})
