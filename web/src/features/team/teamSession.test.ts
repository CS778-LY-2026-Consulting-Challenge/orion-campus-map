import { expect, it } from 'vitest'
import { teamSession } from './teamSession'

it('sends nothing while locked', () => {
  const sessions = teamSession()
  expect(sessions.current()).toBeNull()
  sessions.begin('team secret')
  sessions.end()
  expect(sessions.current()).toBeNull()
})

it('ignores an answer to anything started before Lock, even once the team unlocks again', () => {
  const sessions = teamSession()
  sessions.begin('team secret')
  const before = sessions.current()!
  expect(before.passphrase).toBe('team secret')
  expect(before.lasts()).toBe(true)

  sessions.end()
  expect(before.lasts()).toBe(false)

  sessions.begin('team secret')
  expect(before.lasts()).toBe(false)
  expect(sessions.current()!.lasts()).toBe(true)
})
