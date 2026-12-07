import { expect, it } from 'vitest'
import { rememberWelcomeClosed, welcomeClosed } from './welcome'

const memoryStorage = () => {
  const items = new Map<string, string>()
  return { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => void items.set(key, value) }
}

it('shows the welcome on a first visit, and remembers once it is closed', () => {
  const storage = memoryStorage()
  expect(welcomeClosed(storage)).toBe(false)
  rememberWelcomeClosed(storage)
  expect(welcomeClosed(storage)).toBe(true)
})
