import { expect, it } from 'vitest'
import { rememberWelcomeClosed, welcomeClosed } from './welcome'

const memoryStorage = () => {
  const items = new Map<string, string>()
  return { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => void items.set(key, value) }
}

const blockedStorage = {
  getItem: (): string | null => { throw new DOMException('The operation is insecure.', 'SecurityError') },
  setItem: (): void => { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError') },
}

it('shows the welcome on a first visit, and remembers once it is closed', () => {
  const storage = memoryStorage()
  expect(welcomeClosed(storage)).toBe(false)
  rememberWelcomeClosed(storage)
  expect(welcomeClosed(storage)).toBe(true)
})

it('still shows and closes the welcome when the browser blocks storage', () => {
  expect(welcomeClosed(blockedStorage)).toBe(false)
  expect(() => rememberWelcomeClosed(blockedStorage)).not.toThrow()
  expect(welcomeClosed(null)).toBe(false)
  expect(() => rememberWelcomeClosed(null)).not.toThrow()
})
