import { expect, it } from 'vitest'
import { browserSecret, hmacSha256, reportKey, sha256, toHex } from './reportKey'

const bytes = (text: string) => new TextEncoder().encode(text)

// Expected values from Node's crypto module.
it('computes SHA-256 like the standard, across block boundaries', () => {
  const expected: [string, string][] = [
    ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    ['a'.repeat(55), '9f4390f8d30c2dd92ec9f095b65e2b9ae9b0a925a5258e241c9f1e910f734318'],
    ['a'.repeat(56), 'b35439a4ac6f0948b6d6f9e3c6af0f5f590ce20f1bde7090ef7970686ec6738a'],
    ['a'.repeat(64), 'ffe054fe7ae0cb6dc65c3af9b61d5209f439851db43d0ba5997337df154668eb'],
    ['a'.repeat(200), 'c2a908d98f5df987ade41b5fce213067efbcc21ef2240212a41e54b5e7c28ae5'],
  ]
  for (const [text, hash] of expected) expect(toHex(sha256(bytes(text)))).toBe(hash)
})

it('makes the key as HMAC-SHA-256 of "{facility id}:{report version}", as the server expects', () => {
  const secret = Uint8Array.from({ length: 32 }, (_, i) => i)
  expect(reportKey('f1', 4, secret)).toBe('b7db3002aaa79ddd6241900331c52250d41adbebee1ba85fe981bf89d8c7036e')
  // A secret longer than a block is hashed first.
  expect(toHex(hmacSha256(new Uint8Array(100).fill(7), bytes('x')))).toBe('1c95129ac22ab8f0af308c7c043b197e8e7efe3fb4cf569703012f5c966af6d0')
})

it('gives each report a different key, so two reports cannot be linked to one phone', () => {
  const secret = new Uint8Array(32).fill(1)
  expect(reportKey('f1', 4, secret)).toMatch(/^[0-9a-f]{64}$/)
  expect(reportKey('f1', 4, secret)).not.toBe(reportKey('f1', 5, secret))
  expect(reportKey('f1', 4, secret)).not.toBe(reportKey('f2', 4, secret))
})

it('keeps one secret for the browser', () => {
  const items = new Map<string, string>()
  const storage = { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => { items.set(key, value) } } as Storage
  const first = browserSecret(storage)
  expect(toHex(browserSecret(storage))).toBe(toHex(first))
  expect(items.get('orion.reportSecret')).toBe(toHex(first))
})
