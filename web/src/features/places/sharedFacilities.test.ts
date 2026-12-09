import { expect, it, vi } from 'vitest'
import { ApiError } from '../../api/facilities'
import type { Facility } from '../../shared/types'
import { createFacilityFeed } from './sharedFacilities'

// Made-up test data; not a real facility.
const unknown: Facility = {
  id: 'f1', type: 'water', floorId: 'T1-1', roomId: null, point: [174.77, -36.85],
  name: 'Drinking water', details: null, quantity: 1, version: 1,
  state: { condition: 'unknown', presence: 'present', faultyCount: null, updatedAt: null },
}
const working: Facility = { ...unknown, version: 2, state: { condition: 'working', presence: 'present', faultyCount: 0, updatedAt: '2026-12-08T01:00:00Z' } }

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((r) => { resolve = r })
  return { promise, resolve }
}

it("shows the building's facilities when they load", async () => {
  const onChange = vi.fn()
  const feed = createFacilityFeed(async () => [unknown], onChange)

  await feed.refresh()
  expect(onChange).toHaveBeenLastCalledWith([unknown])
})

it('shows a saved report at once', async () => {
  const onChange = vi.fn()
  const feed = createFacilityFeed(async () => [unknown], onChange)
  await feed.refresh()

  feed.acceptChange(working)
  expect(onChange).toHaveBeenLastCalledWith([working])
})

it('drops a refresh sent before a save finished, so the old state does not come back', async () => {
  const onChange = vi.fn()
  const slowLoad = deferred<Facility[]>()
  const load = vi.fn().mockResolvedValueOnce([unknown]).mockReturnValueOnce(slowLoad.promise)
  const feed = createFacilityFeed(load, onChange)
  await feed.refresh()

  const refreshing = feed.refresh()
  feed.acceptChange(working)
  slowLoad.resolve([unknown])
  await refreshing
  expect(onChange).toHaveBeenLastCalledWith([working])
})

it('keeps a newer version when a later refresh or a replayed answer carries an older one', async () => {
  const onChange = vi.fn()
  const load = vi.fn().mockResolvedValueOnce([unknown]).mockResolvedValueOnce([unknown])
  const feed = createFacilityFeed(load, onChange)
  await feed.refresh()
  feed.acceptChange(working)

  await feed.refresh()
  expect(onChange).toHaveBeenLastCalledWith([working])
  feed.acceptChange(unknown)
  expect(onChange).toHaveBeenLastCalledWith([working])
})

it('shows nothing once its feed was stopped', async () => {
  const onChange = vi.fn()
  const feed = createFacilityFeed(async () => [unknown], onChange)
  await feed.refresh()

  feed.stop()
  feed.acceptChange(working)
  expect(onChange).toHaveBeenCalledTimes(1)
})

it("shows other people's updates on the next refresh", async () => {
  const onChange = vi.fn()
  const load = vi.fn().mockResolvedValueOnce([unknown]).mockResolvedValueOnce([working])
  const feed = createFacilityFeed(load, onChange)

  await feed.refresh()
  await feed.refresh()
  expect(onChange).toHaveBeenLastCalledWith([working])
})

it('keeps the last list when the server cannot be reached', async () => {
  const onChange = vi.fn()
  const load = vi.fn().mockResolvedValueOnce([unknown]).mockRejectedValueOnce(new ApiError('offline', 'Could not reach the server.'))
  const onStatus = vi.fn()
  const feed = createFacilityFeed(load, onChange, onStatus)

  await feed.refresh()
  await expect(feed.refresh()).resolves.toBeUndefined()
  expect(onChange).toHaveBeenCalledTimes(1)
  expect(onStatus).toHaveBeenLastCalledWith('ready')
})

it('shows a newly added facility at once and keeps it when an older refresh returns', async () => {
  const onChange = vi.fn()
  const stale = deferred<Facility[]>()
  const load = vi.fn().mockResolvedValueOnce([unknown]).mockReturnValueOnce(stale.promise)
  const feed = createFacilityFeed(load, onChange)
  await feed.refresh()
  const refreshing = feed.refresh()
  const added: Facility = { ...unknown, id: 'new-printer', type: 'other', name: 'Printer' }
  feed.acceptAddition(added)
  expect(onChange).toHaveBeenLastCalledWith([unknown, added])
  stale.resolve([unknown])
  await refreshing
  expect(onChange).toHaveBeenLastCalledWith([unknown, added])
  feed.acceptAddition(added)
  expect(onChange).toHaveBeenLastCalledWith([unknown, added])
})

it('reports a failed initial load separately from a genuinely empty collection and recovers on retry', async () => {
  const onChange = vi.fn()
  const onStatus = vi.fn()
  const load = vi.fn().mockRejectedValueOnce(new ApiError('offline', 'Offline')).mockResolvedValueOnce([])
  const feed = createFacilityFeed(load, onChange, onStatus)
  await feed.refresh()
  expect(onStatus).toHaveBeenLastCalledWith('failed')
  expect(onChange).not.toHaveBeenCalled()
  await feed.refresh()
  expect(onStatus).toHaveBeenLastCalledWith('ready')
  expect(onChange).toHaveBeenLastCalledWith([])
})

it('does not publish an error from an aborted or stopped refresh', async () => {
  const onStatus = vi.fn()
  const feed = createFacilityFeed(async () => { throw new ApiError('offline', 'Offline') }, vi.fn(), onStatus)
  const loading = feed.refresh()
  feed.stop()
  await loading
  expect(onStatus).not.toHaveBeenCalled()
})

it('reloads the complete list when an addition finishes during the initial load', async () => {
  const initial = deferred<Facility[]>()
  const afterAddition = deferred<Facility[]>()
  const added: Facility = { ...unknown, id: 'new' }
  const onChange = vi.fn()
  const load = vi.fn().mockReturnValueOnce(initial.promise).mockReturnValueOnce(afterAddition.promise)
  const feed = createFacilityFeed(load, onChange)
  const firstLoad = feed.refresh()
  feed.acceptAddition(added)
  expect(load).toHaveBeenCalledTimes(2)
  expect(onChange).toHaveBeenLastCalledWith([added])
  afterAddition.resolve([unknown, added])
  await afterAddition.promise
  expect(onChange).toHaveBeenLastCalledWith([unknown, added])
  initial.resolve([unknown])
  await firstLoad
  expect(onChange).toHaveBeenLastCalledWith([unknown, added])
})

it('keeps the newly added facility visible if the replacement initial load fails', async () => {
  const initial = deferred<Facility[]>()
  const added: Facility = { ...unknown, id: 'new' }
  const onStatus = vi.fn()
  const load = vi.fn().mockReturnValueOnce(initial.promise).mockRejectedValueOnce(new ApiError('offline', 'Offline'))
  const feed = createFacilityFeed(load, vi.fn(), onStatus)
  const firstLoad = feed.refresh()
  feed.acceptAddition(added)
  await Promise.resolve()
  expect(onStatus).toHaveBeenLastCalledWith('ready')
  initial.resolve([])
  await firstLoad
})

it('shows a moved or removed facility at once and keeps it so when an older refresh returns', async () => {
  const onChange = vi.fn()
  const other: Facility = { ...unknown, id: 'f2' }
  const stale = deferred<Facility[]>()
  const load = vi.fn().mockResolvedValueOnce([unknown, other]).mockReturnValueOnce(stale.promise)
  const feed = createFacilityFeed(load, onChange)
  await feed.refresh()
  const refreshing = feed.refresh()
  const moved: Facility = { ...unknown, version: 2, floorId: 'T1-2', point: [174.78, -36.86] }

  feed.acceptChange(moved)
  feed.acceptRemoval({ id: other.id, removed: true, removedAt: '2026-12-09T01:00:00Z', version: 2 })

  expect(onChange).toHaveBeenLastCalledWith([moved])
  stale.resolve([unknown, other])
  await refreshing
  expect(onChange).toHaveBeenLastCalledWith([moved])
})

it('keeps a restored facility when an older removal receipt is replayed', async () => {
  const restored = { ...working, version: 3 }
  const onChange = vi.fn()
  const load = vi.fn().mockResolvedValueOnce([restored]).mockResolvedValueOnce([unknown])
  const feed = createFacilityFeed(load, onChange)
  await feed.refresh()

  feed.acceptRemoval({ id: restored.id, removed: true, removedAt: '2026-12-09T01:00:00Z', version: 2 })

  expect(onChange).toHaveBeenLastCalledWith([restored])
  await feed.refresh()
  expect(onChange).toHaveBeenLastCalledWith([restored])
})

it('keeps a newer location when the original addition response is replayed', async () => {
  const moved = { ...unknown, version: 2, floorId: 'T1-2' }
  const onChange = vi.fn()
  const feed = createFacilityFeed(async () => [moved], onChange)
  await feed.refresh()

  feed.acceptAddition(unknown)

  expect(onChange).toHaveBeenLastCalledWith([moved])
})

it('keeps a removal across old addition responses and lists, but accepts a newer undo', async () => {
  const restored = { ...unknown, version: 3 }
  const onChange = vi.fn()
  const load = vi.fn().mockResolvedValueOnce([unknown]).mockResolvedValueOnce([unknown]).mockResolvedValueOnce([restored])
  const feed = createFacilityFeed(load, onChange)
  await feed.refresh()

  feed.acceptRemoval({ id: unknown.id, removed: true, removedAt: '2026-12-09T01:00:00Z', version: 2 })
  feed.acceptAddition(unknown)
  expect(onChange).toHaveBeenLastCalledWith([])
  await feed.refresh()
  expect(onChange).toHaveBeenLastCalledWith([])

  await feed.refresh()
  expect(onChange).toHaveBeenLastCalledWith([restored])
})
