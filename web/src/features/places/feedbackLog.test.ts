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

it('lets an action be claimed once, and again only after a claim the server did not count is taken back', () => {
  const log = createFeedbackLog(memoryStorage())
  expect(log.claim('f1', 4, 'thanked')).toBe(true)
  expect(log.claim('f1', 4, 'thanked')).toBe(false)
  log.unmark('f1', 4, 'thanked')
  expect(log.claim('f1', 4, 'thanked')).toBe(true)
})

it('shares claims between tabs already open, so another tab cannot thank or count the same report again', () => {
  const storage = memoryStorage()
  const tabA = createFeedbackLog(storage)
  const tabB = createFeedbackLog(storage)
  expect(tabA.claim('f1', 4, 'thanked')).toBe(true)
  expect(tabB.claim('f1', 4, 'thanked')).toBe(false)
  expect(tabB.claim('f1', 4, 'seen')).toBe(true)
  expect(tabA.claim('f1', 4, 'seen')).toBe(false)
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

it('still works for the page when storage is blocked', () => {
  const log = createFeedbackLog(null)
  log.mark('f1', 4, 'own')
  expect(log.get('f1', 4)).toEqual({ own: true })
  expect(log.claim('f1', 4, 'own')).toBe(false)
})
