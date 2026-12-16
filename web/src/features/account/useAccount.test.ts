import { expect, it, vi } from 'vitest'
import { startSignIn } from './useAccount'

const steps = (stillOpen: boolean, wake = () => Promise.resolve()) => ({ wake, stillOpen: () => stillOpen, leave: vi.fn(), go: vi.fn() })

it('keeps where the person is, then leaves for Google once the API is awake', async () => {
  const open = steps(true)

  await expect(startSignIn(open, '/')).resolves.toBe('left')
  expect(open.leave).toHaveBeenCalledOnce()
  expect(open.go).toHaveBeenCalledWith('/api/auth/google/start?returnTo=%2F')
})

it('stays on the map when Me was closed while the API was waking', async () => {
  const closed = steps(false)

  await expect(startSignIn(closed, '/')).resolves.toBe('closed')
  expect(closed.leave).not.toHaveBeenCalled()
  expect(closed.go).not.toHaveBeenCalled()
})

it('says sign-in did not work when the API does not wake, and stays', async () => {
  const asleep = steps(true, () => Promise.reject(new Error('offline')))

  await expect(startSignIn(asleep, '/')).resolves.toBe('failed')
  expect(asleep.go).not.toHaveBeenCalled()
})
