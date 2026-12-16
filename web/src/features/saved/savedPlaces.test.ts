import { afterEach, expect, it, vi } from 'vitest'
import { createSavedPlaces, MAX_SAVED, type SavedPlace } from './savedPlaces'

function memoryStorage() {
  const items = new Map<string, string>()
  return { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => { items.set(key, value) } } as Storage
}

// Made-up places.
const printer: SavedPlace = { kind: 'facility', id: 'f-1', buildingCode: '315', name: 'Printer' }
const room: SavedPlace = { kind: 'room', id: '315-4/315-420', buildingCode: '315', name: 'Study room' }

afterEach(() => vi.unstubAllGlobals())

it('saves a place in one tap and unsaves it with the next', () => {
  const list = createSavedPlaces(memoryStorage())
  list.toggle(printer)
  expect(list.isSaved('facility', 'f-1')).toBe(true)
  list.toggle(printer)
  expect(list.isSaved('facility', 'f-1')).toBe(false)
})

it('lists the newest first and keeps the list across page loads', () => {
  const storage = memoryStorage()
  createSavedPlaces(storage).toggle(printer)
  createSavedPlaces(storage).toggle(room)
  expect(createSavedPlaces(storage).list().map((place) => place.id)).toEqual([room.id, printer.id])
})

it('never sends the list to the server', () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  const list = createSavedPlaces(memoryStorage())
  list.toggle(printer)
  list.toggle(room)
  expect(fetch).not.toHaveBeenCalled()
})

it("adds to another tab's list instead of overwriting it", () => {
  const storage = memoryStorage()
  const tabA = createSavedPlaces(storage)
  const tabB = createSavedPlaces(storage)
  tabA.toggle(printer)
  tabB.toggle(room)
  expect(createSavedPlaces(storage).list()).toHaveLength(2)
})

it("shows another tab's change after sync, and tells listeners", () => {
  const storage = memoryStorage()
  const tabA = createSavedPlaces(storage)
  const tabB = createSavedPlaces(storage)
  const listener = vi.fn()
  tabB.subscribe(listener)
  tabA.toggle(printer)
  tabB.sync()
  expect(tabB.isSaved('facility', 'f-1')).toBe(true)
  expect(listener).toHaveBeenCalled()
})

it('keeps at most the newest places', () => {
  const list = createSavedPlaces(memoryStorage())
  for (let i = 0; i <= MAX_SAVED; i++) list.toggle({ ...printer, id: `f-${i}` })
  expect(list.list()).toHaveLength(MAX_SAVED)
  expect(list.isSaved('facility', 'f-0')).toBe(false)
})

it('ignores a stored list it cannot read', () => {
  const storage = memoryStorage()
  storage.setItem('orion.savedPlaces', '[{"kind":"spaceship"}]')
  expect(createSavedPlaces(storage).list()).toEqual([])
})

it('still works for the page when storage is blocked or full', () => {
  const blocked = createSavedPlaces(null)
  blocked.toggle(printer)
  expect(blocked.isSaved('facility', 'f-1')).toBe(true)
  const full = { getItem: () => null, setItem: () => { throw new DOMException('Full', 'QuotaExceededError') } } as unknown as Storage
  const page = createSavedPlaces(full)
  page.toggle(printer)
  page.toggle(room)
  expect(page.list()).toHaveLength(2)
})

it('keeps the places it has when storage stops answering reads, and carries on in memory', () => {
  const items = new Map<string, string>()
  let reads = true
  const flaky = {
    getItem: (key: string) => { if (!reads) throw new DOMException('Denied', 'SecurityError'); return items.get(key) ?? null },
    setItem: (key: string, value: string) => { items.set(key, value) },
  } as Storage
  const list = createSavedPlaces(flaky)
  list.toggle(printer)
  reads = false
  list.toggle(room)
  expect(list.list().map((place) => place.id)).toEqual([room.id, printer.id])
  // The stored list is never overwritten with less than it had.
  expect(JSON.parse(items.get('orion.savedPlaces')!)).toHaveLength(1)
})
