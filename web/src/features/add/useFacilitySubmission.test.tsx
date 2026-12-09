import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { ZodError } from 'zod'
import { ApiError, addFacility } from '../../api/facilities'
import type { BuildingData, NewFacility } from '../../shared/types'
import { useFacilitySubmission } from './useFacilitySubmission'

vi.mock('../../api/facilities', async (original) => ({
  ...await original<typeof import('../../api/facilities')>(),
  addFacility: vi.fn(),
}))

const building: BuildingData = {
  building: { id: 'demo', code: 'D', name: 'Demo', entranceFloorId: 'demo-0', shape: [] },
  floors: [{ id: 'demo-0', buildingId: 'demo', name: '0', order: 0, shape: [] }], rooms: [],
}
const input: NewFacility = { type: 'water', name: 'Water', details: null, floorId: 'demo-0', roomId: null, point: [0, 0], quantity: 1, initialState: { condition: 'unknown', faultyCount: null } }

function submission() {
  const onLockChange = vi.fn()
  const onSaved = vi.fn()
  let submit!: ReturnType<typeof useFacilitySubmission>['submit']
  function Harness() {
    submit = useFacilitySubmission({ building, onSaved, onLockChange }).submit
    return null
  }
  renderToStaticMarkup(<Harness />)
  return { submit, onLockChange, onSaved }
}

it('releases the view lock and surfaces an invalid server response', async () => {
  const error = new ZodError([])
  vi.mocked(addFacility).mockRejectedValueOnce(error)
  const { submit, onLockChange, onSaved } = submission()
  await expect(submit(input)).rejects.toBe(error)
  expect(onLockChange.mock.calls).toEqual([[true], [false]])
  expect(onSaved).not.toHaveBeenCalled()
})

it('keeps an uncertain offline submission locked for its immutable retry', async () => {
  vi.mocked(addFacility).mockRejectedValueOnce(new ApiError('offline', 'Offline'))
  const { submit, onLockChange } = submission()
  await submit(input)
  expect(onLockChange.mock.calls).toEqual([[true]])
})

it('unlocks a rejected submission that the student can correct', async () => {
  vi.mocked(addFacility).mockRejectedValueOnce(new ApiError('rejected', 'Invalid location', 400))
  const { submit, onLockChange } = submission()
  await submit(input)
  expect(onLockChange.mock.calls).toEqual([[true], [false]])
})
