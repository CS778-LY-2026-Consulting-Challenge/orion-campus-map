import { expect, it, vi } from 'vitest'
import { createFeedbackLog, MAX_REPORTS } from './feedbackLog'

function memoryStorage() {
  const items = new Map<string, string>()
  return { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => { items.set(key, value) } } as Storage
}

it('remembers what this browser did for each report, across page loads', () => {
  const storage = memoryStorage()
  createFeedbackLog(storage).mark('f1', 4, 'thanked')
  createFeedbackLog(storage).mark('f1', 4, 'seen')
  expect(createFeedbackLog(storage).get('f1', 4)).toEqual({ thanked: true, seen: true })
})

it('starts a new report with nothing done', () => {
  const log = createFeedbackLog(memoryStorage())
  log.mark('f1', 4, 'confirmed')
  expect(log.get('f1', 5)).toEqual({})
})

it('lets an action be claimed once, and again only after a claim the server did not count is taken back', async () => {
  const log = createFeedbackLog(memoryStorage())
  expect(await log.claim('f1', 4, 'thanked')).toBe(true)
  expect(await log.claim('f1', 4, 'thanked')).toBe(false)
  log.unmark('f1', 4, 'thanked')
  expect(await log.claim('f1', 4, 'thanked')).toBe(true)
})

it('shares claims between tabs already open, so another tab cannot thank or count the same report again', async () => {
  const storage = memoryStorage()
  const tabA = createFeedbackLog(storage)
  const tabB = createFeedbackLog(storage)
  expect(await tabA.claim('f1', 4, 'thanked')).toBe(true)
  expect(await tabB.claim('f1', 4, 'thanked')).toBe(false)
  expect(await tabB.claim('f1', 4, 'seen')).toBe(true)
  expect(await tabA.claim('f1', 4, 'seen')).toBe(false)
})

it("adds to another tab's marks instead of overwriting them", () => {
  const storage = memoryStorage()
  const tabA = createFeedbackLog(storage)
  const tabB = createFeedbackLog(storage)
  tabA.mark('f1', 4, 'own')
  tabB.mark('f2', 7, 'thanked')
  const later = createFeedbackLog(storage)
  expect(later.get('f1', 4)).toEqual({ own: true })
  expect(later.get('f2', 7)).toEqual({ thanked: true })
})

it("shows another tab's change after sync, and tells listeners", () => {
  const storage = memoryStorage()
  const tabA = createFeedbackLog(storage)
  const tabB = createFeedbackLog(storage)
  const listener = vi.fn()
  tabB.subscribe(listener)
  tabA.mark('f1', 4, 'own')
  tabB.sync()
  expect(tabB.get('f1', 4)).toEqual({ own: true })
  expect(listener).toHaveBeenCalled()
})

it('drops obsolete and seen-only reports first, keeping own and thanked marks of current reports', () => {
  const log = createFeedbackLog(memoryStorage())
  log.mark('kept', 1, 'thanked')
  log.mark('mine', 1, 'own')
  log.mark('replaced', 1, 'thanked')
  log.mark('replaced', 2, 'seen')
  for (let i = 0; i < MAX_REPORTS; i++) log.mark(`seen-${i}`, 1, 'seen')
  expect(log.get('kept', 1)).toEqual({ thanked: true })
  expect(log.get('mine', 1)).toEqual({ own: true })
  expect(log.get('replaced', 1)).toEqual({})
  expect(log.get(`seen-${MAX_REPORTS - 1}`, 1)).toEqual({ seen: true })
})

it('ignores a stored list it cannot read', () => {
  const storage = memoryStorage()
  storage.setItem('orion.reportFeedback', '{"not":"a list"}')
  expect(createFeedbackLog(storage).get('f1', 4)).toEqual({})
})

it('still works for the page when storage is blocked', async () => {
  const log = createFeedbackLog(null)
  log.mark('f1', 4, 'own')
  expect(log.get('f1', 4)).toEqual({ own: true })
  expect(await log.claim('f1', 4, 'own')).toBe(false)
})

/** Web Locks as a browser gives them: one holder at a time, the rest wait in turn. */
function fakeLocks() {
  let queue: Promise<unknown> = Promise.resolve()
  return { request: (_name: string, callback: () => unknown) => (queue = queue.then(async () => { await null; return callback() })) }
}

it('lets only one of two tabs claim a thanks when they claim at the same moment', async () => {
  const storage = memoryStorage()
  const locks = fakeLocks()
  const tabA = createFeedbackLog(storage, locks)
  const tabB = createFeedbackLog(storage, locks)
  const claims = await Promise.all([tabA.claim('f1', 4, 'thanked'), tabB.claim('f1', 4, 'thanked')])
  expect(claims.filter(Boolean)).toHaveLength(1)
})

it("never lets another tab's write slip between a claim's read and its write", async () => {
  const storage = memoryStorage()
  const locks = fakeLocks()
  const tabA = createFeedbackLog(storage, locks)
  const tabB = createFeedbackLog(storage, locks)
  // Tab B's claim starts while tab A's is waiting for the lock: it must wait too and then see A's mark.
  const first = tabA.claim('f1', 4, 'thanked')
  const second = tabB.claim('f1', 4, 'thanked')
  expect([await first, await second]).toEqual([true, false])
})

it('keeps marks in memory once storage stops taking writes, so the page cannot thank twice', async () => {
  const items = new Map<string, string>()
  const full = { getItem: (key: string) => items.get(key) ?? null, setItem: () => { throw new DOMException('Full', 'QuotaExceededError') } } as unknown as Storage
  const log = createFeedbackLog(full)
  expect(await log.claim('f1', 4, 'thanked')).toBe(true)
  expect(await log.claim('f1', 4, 'thanked')).toBe(false)
  expect(log.get('f1', 4)).toEqual({ thanked: true })
})

it('keeps the marks it has when storage stops answering reads', async () => {
  const items = new Map<string, string>()
  let reads = true
  const flaky = {
    getItem: (key: string) => { if (!reads) throw new DOMException('Denied', 'SecurityError'); return items.get(key) ?? null },
    setItem: (key: string, value: string) => { items.set(key, value) },
  } as Storage
  const log = createFeedbackLog(flaky)
  expect(await log.claim('f1', 4, 'thanked')).toBe(true)
  reads = false
  expect(await log.claim('f1', 4, 'thanked')).toBe(false)
  expect(log.get('f1', 4)).toEqual({ thanked: true })
})
