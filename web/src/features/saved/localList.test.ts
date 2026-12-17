import { expect, it } from 'vitest'
import { z } from 'zod'
import { createLocalList } from './localList'

function memoryStorage() {
  const items = new Map<string, string>()
  return { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => { items.set(key, value) } } as Storage
}

it('keeps a list across page loads and at most the newest items', () => {
  const storage = memoryStorage()
  createLocalList('k', z.number(), 2, storage).update((list) => [1, ...list])
  createLocalList('k', z.number(), 2, storage).update((list) => [2, ...list])
  createLocalList('k', z.number(), 2, storage).update((list) => [3, ...list])
  expect(createLocalList('k', z.number(), 2, storage).list()).toEqual([3, 2])
})

it("adds to another tab's list instead of overwriting it", () => {
  const storage = memoryStorage()
  const tabA = createLocalList('k', z.number(), 10, storage)
  const tabB = createLocalList('k', z.number(), 10, storage)
  tabA.update((list) => [1, ...list])
  tabB.update((list) => [2, ...list])
  expect(createLocalList('k', z.number(), 10, storage).list()).toEqual([2, 1])
})

it('keeps what it has when storage stops answering reads, and when it is blocked', () => {
  const items = new Map<string, string>()
  let reads = true
  const flaky = {
    getItem: (key: string) => { if (!reads) throw new DOMException('Denied', 'SecurityError'); return items.get(key) ?? null },
    setItem: (key: string, value: string) => { items.set(key, value) },
  } as Storage
  const list = createLocalList('k', z.number(), 10, flaky)
  list.update((items) => [1, ...items])
  reads = false
  list.update((items) => [2, ...items])
  expect(list.list()).toEqual([2, 1])
  const blocked = createLocalList('k', z.number(), 10, null)
  blocked.update(() => [5])
  expect(blocked.list()).toEqual([5])
})

it('ignores stored items it cannot read', () => {
  const storage = memoryStorage()
  storage.setItem('k', '["not a number"]')
  expect(createLocalList('k', z.number(), 10, storage).list()).toEqual([])
})
