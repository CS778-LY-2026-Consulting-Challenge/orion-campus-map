import { afterEach, expect, it, vi } from 'vitest'
import type { Facility, NewFacility, WaitingChange } from '../shared/types'
import { ApiError, addFacility, canRetry, decideChange, editFacility, listFacilities, listRecentUpdates, listWaitingChanges, newRequestId, removeFacility, undoUpdate, updateFacilityState } from './facilities'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

// Made-up test data; not a real facility.
const facility: Facility = {
  id: '6f1c2d3e-0000-4000-8000-000000000001',
  type: 'water',
  floorId: 'T1-1',
  roomId: null,
  point: [174.77, -36.85],
  name: 'Drinking water',
  details: null,
  quantity: 8,
  version: 3,
  state: { condition: 'not-working', presence: 'present', faultyCount: 2, updatedAt: '2026-12-09T01:00:00Z' },
}

const REQUEST_ID = '6f1c2d3e-0000-4000-8000-0000000000aa'

function stubFetch(response: Response) {
  const fetch = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetch)
  return fetch
}

it("loads a building's facilities, saying which types and that groups the app understands", async () => {
  const fetch = stubFetch(Response.json([facility]))

  await expect(listFacilities('T1')).resolves.toEqual([facility])
  expect(fetch).toHaveBeenCalledWith('/api/buildings/T1/facilities?types=microwave,printer,vending,water,other&includeGroups=true&includePartial=true', expect.anything())
})

it('skips a facility of a type the app does not know, so an older or newer API cannot break the whole list', async () => {
  stubFetch(Response.json([{ ...facility, id: 'old-toilet', type: 'toilet' }, facility]))

  await expect(listFacilities('T1')).resolves.toEqual([facility])
})

it('rejects facility data that does not match the shared types', async () => {
  stubFetch(Response.json([{ ...facility, state: { condition: 'broken' } }]))

  await expect(listFacilities('T1')).rejects.toThrow()
})

it('sends a new facility as JSON', async () => {
  const fetch = stubFetch(Response.json(facility, { status: 201 }))
  const input: NewFacility = { type: 'water', floorId: 'T1-1', roomId: null, point: [174.77, -36.85], name: 'Drinking water', details: null, quantity: 8, initialState: { condition: 'not-working', faultyCount: 2 } }

  await expect(addFacility(input, REQUEST_ID)).resolves.toEqual(facility)
  const [url, init] = fetch.mock.calls[0]
  expect(url).toBe('/api/facilities')
  expect(init.method).toBe('POST')
  expect(JSON.parse(init.body)).toEqual(input)
})

it('sends a report with the version it was made from and its request ID', async () => {
  const fetch = stubFetch(Response.json(facility))

  await updateFacilityState(facility.id, 3, { condition: 'not-working', presence: 'present', faultyCount: 2 }, REQUEST_ID)
  const [url, init] = fetch.mock.calls[0]
  expect(url).toBe(`/api/facilities/${facility.id}/state`)
  expect(init.method).toBe('PATCH')
  expect(JSON.parse(init.body)).toEqual({ condition: 'not-working', presence: 'present', faultyCount: 2 })
  expect(init.headers['Idempotency-Key']).toBe(REQUEST_ID)
  expect(init.headers['If-Match']).toBe('"3"')
})

it('reports a change someone else saved first as status 412, which is not retried unchanged', async () => {
  stubFetch(Response.json({ error: 'version-conflict', message: 'Someone else changed this facility just now.' }, { status: 412 }))

  const error = await updateFacilityState(facility.id, 2, { condition: 'working', presence: 'present', faultyCount: 0 }, REQUEST_ID).catch((e: unknown) => e)
  expect(error).toMatchObject({ kind: 'rejected', status: 412 })
  expect(canRetry(error as ApiError)).toBe(false)
  expect(canRetry(new ApiError('offline', 'Could not reach the server.'))).toBe(true)
  expect(canRetry(new ApiError('rejected', 'Too many requests.', 429))).toBe(true)
})

it("reports the server's message when it refuses a request", async () => {
  stubFetch(Response.json({ error: 'invalid', message: 'Choose a shown floor.' }, { status: 400 }))

  const error = await addFacility({ ...facility, initialState: { condition: 'unknown', faultyCount: null } }, REQUEST_ID).catch((e: unknown) => e)
  expect(error).toBeInstanceOf(ApiError)
  expect(error).toMatchObject({ kind: 'rejected', status: 400, message: 'Choose a shown floor.' })
})

it('still reports a refusal when the error is not our JSON', async () => {
  stubFetch(new Response('<html>Bad gateway</html>', { status: 502 }))

  await expect(updateFacilityState(facility.id, 3, { condition: 'unknown', presence: 'absent', faultyCount: null }, REQUEST_ID)).rejects.toMatchObject({ kind: 'rejected', status: 502 })
})

it('reports offline when the server cannot be reached', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

  await expect(updateFacilityState(facility.id, 3, { condition: 'not-working', presence: 'present', faultyCount: 1 }, REQUEST_ID)).rejects.toMatchObject({ kind: 'offline' })
})

it('reports offline when a save waits longer than the timeout', async () => {
  const timedOut = AbortSignal.abort(new DOMException('The operation timed out.', 'TimeoutError'))
  vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(timedOut)
  vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => Promise.reject(init.signal?.reason)))

  await expect(updateFacilityState(facility.id, 3, { condition: 'working', presence: 'present', faultyCount: 0 }, REQUEST_ID)).rejects.toMatchObject({ kind: 'offline' })
})

it('reports offline when the answer breaks off after its headers arrived', async () => {
  const brokenBody = new ReadableStream({ start: (stream) => stream.error(new DOMException('The operation timed out.', 'TimeoutError')) })
  stubFetch(new Response(brokenBody, { status: 200 }))

  await expect(updateFacilityState(facility.id, 3, { condition: 'working', presence: 'present', faultyCount: 0 }, REQUEST_ID)).rejects.toMatchObject({ kind: 'offline' })
})

it('makes request IDs without crypto.randomUUID, which plain-HTTP pages lack', () => {
  vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })

  const first = newRequestId()
  expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  expect(newRequestId()).not.toBe(first)
})

it("passes on the caller's own abort", async () => {
  const controller = new AbortController()
  controller.abort()
  vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => Promise.reject(init.signal?.reason)))

  await expect(listFacilities('T1', controller.signal)).rejects.toHaveProperty('name', 'AbortError')
})

it('sends the team passphrase in a header, not the URL', async () => {
  const fetch = stubFetch(Response.json([]))

  await listRecentUpdates('T1', 'test-passphrase')
  const [url, init] = fetch.mock.calls[0]
  expect(url).toBe('/api/updates?building=T1')
  expect(init.headers).toEqual({ 'X-Team-Passphrase': 'test-passphrase' })
})

it('undoes an update', async () => {
  const fetch = stubFetch(new Response(null, { status: 204 }))

  await expect(undoUpdate('42', 'test-passphrase')).resolves.toBeUndefined()
  expect(fetch.mock.calls[0][0]).toBe('/api/updates/42/undo')
})

it('saves and reads an Other facility with its custom name', async () => {
  const other = { ...facility, type: 'other', name: 'Printer supplies cupboard' } as const
  const fetch = stubFetch(Response.json(other, { status: 201 }))
  const input: NewFacility = { ...other, point: [...facility.point], initialState: { condition: 'unknown', faultyCount: null } }
  await expect(addFacility(input, REQUEST_ID)).resolves.toMatchObject({ type: 'other', name: 'Printer supplies cupboard' })
  expect(JSON.parse(fetch.mock.calls[0][1].body).type).toBe('other')
})

it('retries a failed addition with the same request ID and unchanged input', async () => {
  const fetch = vi.fn()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(Response.json(facility, { status: 201 }))
  vi.stubGlobal('fetch', fetch)
  const input: NewFacility = { type: 'water', floorId: facility.floorId, roomId: null, point: facility.point, name: 'Water', details: null, quantity: 1, initialState: { condition: 'unknown', faultyCount: null } }
  await expect(addFacility(input, REQUEST_ID)).rejects.toBeInstanceOf(ApiError)
  await expect(addFacility(input, REQUEST_ID)).resolves.toEqual(facility)
  const first = fetch.mock.calls[0][1]
  const retry = fetch.mock.calls[1][1]
  expect(first.headers['Idempotency-Key']).toBe(REQUEST_ID)
  expect(retry.headers).toEqual(first.headers)
  expect(retry.body).toBe(first.body)
  expect(retry.method).toBe(first.method)
})


it('normalizes legacy default printer and vending names at the API boundary', async () => {
  stubFetch(Response.json([
    { ...facility, type: 'other', name: 'Printer' },
    { ...facility, type: 'other', name: ' Vending machine ' },
    { ...facility, type: 'other', name: 'Printer supplies cupboard' },
    { ...facility, type: 'water', name: 'Printer' },
  ]))
  const results = await listFacilities('T1')
  expect(results.map(({ type }) => type)).toEqual(['printer', 'vending', 'other', 'water'])
})

it('preserves the normalized category after a legacy API state update', async () => {
  stubFetch(Response.json({ ...facility, type: 'other', name: 'Printer' }))
  await expect(updateFacilityState(facility.id, 3, { condition: 'working', presence: 'present', faultyCount: 0 }, REQUEST_ID))
    .resolves.toMatchObject({ type: 'printer' })
})

it('asks for a whole group to be removed, with its version and request ID, and reads the facility as it still is', async () => {
  const waiting = { ...facility, waitingChanges: 1 }
  const fetch = stubFetch(Response.json(waiting, { status: 202 }))

  await expect(removeFacility(facility.id, 3, REQUEST_ID)).resolves.toEqual(waiting)
  const [url, init] = fetch.mock.calls[0]
  expect(url).toBe(`/api/facilities/${facility.id}?waits=true`)
  expect(init.method).toBe('DELETE')
  expect(init.headers).toEqual({ 'Idempotency-Key': REQUEST_ID, 'If-Match': '"3"' })
})

it('sends the corrected total, location, name and details in one versioned, idempotent request that waits for a check', async () => {
  const waiting = { ...facility, waitingChanges: 1 }
  const fetch = stubFetch(Response.json(waiting, { status: 202 }))
  const edit = { quantity: 1, floorId: 'T1-2', roomId: null, point: [174.77, -36.85] as [number, number], name: 'Charger', details: '' }
  await expect(editFacility(facility.id, 3, edit, REQUEST_ID)).resolves.toEqual(waiting)
  const [url, init] = fetch.mock.calls[0]
  expect(url).toBe(`/api/facilities/${facility.id}?waits=true`)
  expect(init.method).toBe('PATCH')
  expect(JSON.parse(init.body)).toEqual(edit)
  expect(init.headers['If-Match']).toBe('"3"')
  expect(init.headers['Idempotency-Key']).toBe(REQUEST_ID)
})

const change: WaitingChange = {
  id: '7', kind: 'edited', at: '2026-12-14T01:00:00Z', facility,
  proposed: { quantity: 10, place: null, name: null, details: '' },
}

it('lists the changes waiting for a check, with the passphrase in a header', async () => {
  const added: WaitingChange = { ...change, id: '8', kind: 'added', proposed: null }
  const fetch = stubFetch(Response.json([change, added]))

  await expect(listWaitingChanges('T1', 'test-passphrase')).resolves.toEqual([change, added])
  const [url, init] = fetch.mock.calls[0]
  expect(url).toBe('/api/waiting-changes?building=T1')
  expect(init.headers).toEqual({ 'X-Team-Passphrase': 'test-passphrase' })
})

it('rejects a waiting change that does not match the shared types', async () => {
  stubFetch(Response.json([{ ...change, kind: 'painted' }]))
  await expect(listWaitingChanges('T1', 'test-passphrase')).rejects.toThrow()
})

it.each(['approve', 'reject'] as const)('sends the decision to %s with the version the team saw', async (decision) => {
  const fetch = stubFetch(new Response(null, { status: 204 }))

  await expect(decideChange(change, decision, 'test-passphrase')).resolves.toBeUndefined()
  const [url, init] = fetch.mock.calls[0]
  expect(url).toBe(`/api/waiting-changes/7/${decision}`)
  expect(init.method).toBe('POST')
  expect(init.headers).toEqual({ 'X-Team-Passphrase': 'test-passphrase', 'If-Match': '"3"' })
})
