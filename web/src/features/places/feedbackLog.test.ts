import { expect, it } from 'vitest'
import { createFeedbackLog } from './feedbackLog'

function memoryStorage() {
  const items = new Map<string, string>()
  return { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => { items.set(key, value) } } as Storage
}

it('remembers what this phone did for each report, across page loads', () => {
  const storage = memoryStorage()
  createFeedbackLog(storage).mark('f1', 4, 'thanked')
  const log = createFeedbackLog(storage)
  log.mark('f1', 4, 'seen')
  expect(createFeedbackLog(storage).get('f1', 4)).toEqual({ thanked: true, seen: true })
})

it('starts a new report with nothing done', () => {
  const log = createFeedbackLog(memoryStorage())
  log.mark('f1', 4, 'confirmed')
  expect(log.get('f1', 5)).toEqual({})
})

it('ignores a stored list it cannot read', () => {
  const storage = memoryStorage()
  storage.setItem('orion.reportFeedback', '{"not":"a list"}')
  expect(createFeedbackLog(storage).get('f1', 4)).toEqual({})
})

it('keeps the most recent reports when the list grows long', () => {
  const log = createFeedbackLog(memoryStorage())
  for (let version = 1; version <= 301; version++) log.mark('f1', version, 'seen')
  expect(log.get('f1', 1)).toEqual({})
  expect(log.get('f1', 301)).toEqual({ seen: true })
})

it('still works for the page when storage is blocked', () => {
  const log = createFeedbackLog(null)
  log.mark('f1', 4, 'own')
  expect(log.get('f1', 4)).toEqual({ own: true })
})
