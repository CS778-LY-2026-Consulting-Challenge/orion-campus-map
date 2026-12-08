import { expect, it, vi } from 'vitest'
import { ApiError } from '../../api/facilities'
import type { Facility } from '../../shared/types'
import { createFacilityFeed } from './sharedFacilities'

// Made-up test data; not a real facility.
const unknown: Facility = {
  id: 'f1', type: 'water', floorId: 'T1-1', roomId: null, point: [174.77, -36.85],
  name: 'Drinking water', details: null,
  state: { condition: 'unknown', presence: 'unknown', updatedAt: null },
}
const working: Facility = { ...unknown, state: { condition: 'working', presence: 'present', updatedAt: '2026-12-08T01:00:00Z' } }

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((r) => { resolve = r })
  return { promise, resolve }
}

it("shows the building's facilities when they load", async () => {
  const onChange = vi.fn()
  const feed = createFacilityFeed(async () => [unknown], vi.fn(), onChange)

  await feed.refresh()
  expect(onChange).toHaveBeenLastCalledWith([unknown])
})

it('shows a saved state at once', async () => {
  const onChange = vi.fn()
  const feed = createFacilityFeed(async () => [unknown], async () => working, onChange)
  await feed.refresh()

  await feed.updateState('f1', { condition: 'working' }, 'request-1')
  expect(onChange).toHaveBeenLastCalledWith([working])
})

it('keeps the list unchanged when a save fails', async () => {
  const onChange = vi.fn()
  const feed = createFacilityFeed(async () => [unknown], async () => { throw new ApiError('offline', 'Could not reach the server.') }, onChange)
  await feed.refresh()

  await expect(feed.updateState('f1', { condition: 'working' }, 'request-1')).rejects.toBeInstanceOf(ApiError)
  expect(onChange).toHaveBeenCalledTimes(1)
})

it('drops a refresh sent before a save finished, so the old state does not come back', async () => {
  const onChange = vi.fn()
  const slowLoad = deferred<Facility[]>()
  const load = vi.fn().mockResolvedValueOnce([unknown]).mockReturnValueOnce(slowLoad.promise)
  const feed = createFacilityFeed(load, async () => working, onChange)
  await feed.refresh()

  const refreshing = feed.refresh()
  await feed.updateState('f1', { condition: 'working' }, 'request-1')
  slowLoad.resolve([unknown])
  await refreshing
  expect(onChange).toHaveBeenLastCalledWith([working])
})

it('shows nothing from a save that finishes after its feed was stopped', async () => {
  const onChange = vi.fn()
  const slowSave = deferred<Facility>()
  const feed = createFacilityFeed(async () => [unknown], () => slowSave.promise, onChange)
  await feed.refresh()

  const saving = feed.updateState('f1', { condition: 'working' }, 'request-1')
  feed.stop()
  slowSave.resolve(working)
  await saving
  expect(onChange).toHaveBeenCalledTimes(1)
})

it("shows other people's updates on the next refresh", async () => {
  const onChange = vi.fn()
  const load = vi.fn().mockResolvedValueOnce([unknown]).mockResolvedValueOnce([working])
  const feed = createFacilityFeed(load, vi.fn(), onChange)

  await feed.refresh()
  await feed.refresh()
  expect(onChange).toHaveBeenLastCalledWith([working])
})

it('keeps the last list when the server cannot be reached', async () => {
  const onChange = vi.fn()
  const load = vi.fn().mockResolvedValueOnce([unknown]).mockRejectedValueOnce(new ApiError('offline', 'Could not reach the server.'))
  const feed = createFacilityFeed(load, vi.fn(), onChange)

  await feed.refresh()
  await expect(feed.refresh()).resolves.toBeUndefined()
  expect(onChange).toHaveBeenCalledTimes(1)
})
