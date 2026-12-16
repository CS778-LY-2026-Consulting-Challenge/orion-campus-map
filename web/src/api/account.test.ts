import { afterEach, expect, it, vi } from 'vitest'
import { deleteAccount, readSignIn, signInAddress, signOut, wakeApi } from './account'

afterEach(() => {
  vi.unstubAllGlobals()
})

function stubFetch(response: () => Response) {
  const fetch = vi.fn().mockImplementation(async () => response())
  vi.stubGlobal('fetch', fetch)
  return fetch
}

const refused = (status: number, error: string) => () => Response.json({ error, message: 'Refused.' }, { status })

it('reads the signed-in role from the API', async () => {
  const fetch = stubFetch(() => Response.json({ role: 'member' }))

  await expect(readSignIn()).resolves.toEqual({ kind: 'signed-in', me: { role: 'member' } })
  expect(fetch.mock.calls[0][0]).toBe('/api/me')
})

it('tells signed out from a session that ended', async () => {
  stubFetch(refused(401, 'signed-out'))
  await expect(readSignIn()).resolves.toEqual({ kind: 'signed-out', ended: false })

  stubFetch(refused(401, 'session-ended'))
  await expect(readSignIn()).resolves.toEqual({ kind: 'signed-out', ended: true })
})

it('fails when the API cannot say, rather than guessing', async () => {
  stubFetch(refused(503, 'unavailable'))

  await expect(readSignIn()).rejects.toThrow()
})

it('starts a sign-in with Google, returning to a path on this site', () => {
  expect(signInAddress('/?a=1')).toBe('/api/auth/google/start?returnTo=%2F%3Fa%3D1')
})

it('waits for the API to wake before a sign-in leaves the page', async () => {
  const fetch = stubFetch(() => Response.json({ status: 'ok', commit: null }))

  await wakeApi()
  expect(fetch.mock.calls[0][0]).toBe('/api/health')
})

it('signs out and deletes the account with the session cookie, on our own site', async () => {
  const fetch = stubFetch(() => new Response(null, { status: 204 }))

  await signOut()
  await deleteAccount()

  expect(fetch.mock.calls.map(([path, init]) => `${init.method} ${path} ${init.credentials ?? 'same-origin'}`))
    .toEqual(['DELETE /api/auth/session same-origin', 'DELETE /api/me same-origin'])
})
