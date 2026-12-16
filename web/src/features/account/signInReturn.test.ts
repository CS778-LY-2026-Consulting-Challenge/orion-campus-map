import { expect, it, vi } from 'vitest'
import { rememberPlace, returnPath, takePlace, takeSignInResult, type ReturnPlace } from './signInReturn'

function memoryStorage() {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
}

const place: ReturnPlace = {
  view: { center: [174.77, -36.85], zoom: 17, bearing: 20, pitch: 40 },
  selectedBuilding: 'T1',
  filter: { roomCategories: ['study'], facilityTypes: ['water'], onlyWorking: true },
}

it('opens once at the place the person left to sign in', () => {
  const storage = memoryStorage()
  rememberPlace(place, storage)

  expect(takePlace(storage)).toEqual(place)
  // A later visit opens on the map as usual.
  expect(takePlace(storage)).toBeNull()
})

it('ignores a kept place it cannot read', () => {
  const storage = memoryStorage()
  storage.setItem('orion:sign-in-return', '{"view":"somewhere"}')

  expect(takePlace(storage)).toBeNull()
})

it('works where the browser blocks storage', () => {
  const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') }, removeItem: () => {} }

  expect(() => rememberPlace(place, blocked)).not.toThrow()
  expect(takePlace(blocked)).toBeNull()
})

it('reads a cancelled or failed sign-in once, and takes it out of the address', () => {
  const history = { state: null, replaceState: vi.fn() }

  expect(takeSignInResult({ href: 'https://site.example/?a=1&signin=cancelled#x' }, history)).toBe('cancelled')
  expect(history.replaceState).toHaveBeenCalledWith(null, '', '/?a=1#x')
  expect(takeSignInResult({ href: 'https://site.example/?signin=failed' }, history)).toBe('failed')
  expect(takeSignInResult({ href: 'https://site.example/' }, history)).toBeNull()
})

it('takes an unknown result out of the address without showing it', () => {
  const history = { state: null, replaceState: vi.fn() }

  expect(takeSignInResult({ href: 'https://site.example/?signin=<b>' }, history)).toBeNull()
  expect(history.replaceState).toHaveBeenCalledWith(null, '', '/')
})

it('returns to this page, on this site', () => {
  expect(returnPath({ pathname: '/', search: '?a=1' })).toBe('/?a=1')
})
