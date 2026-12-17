import { afterEach, expect, it, vi } from 'vitest'
import { CHECK_EVERY_MS, startChecks } from './useFollowWatch'
import { forgetEveryBuilding, loadEveryBuilding, REUSE_FOR_MS } from './everyBuilding'
import { BUILDINGS_IN_3D } from '../../map/floor3d/diorama/styles'
import { ApiError } from '../../api/facilities'

function fakeClock() {
  let tick: (() => void) | null = null
  let visibility: (() => void) | null = null
  let visible = true
  return {
    clock: {
      every: (run: () => void, ms: number) => { expect(ms).toBe(CHECK_EVERY_MS); tick = run; return () => { tick = null } },
      onVisible: (run: () => void) => { visibility = run; return () => { visibility = null } },
      visible: () => visible,
    },
    tick: () => tick?.(),
    show: (now: boolean) => { visible = now; visibility?.() },
  }
}

afterEach(() => forgetEveryBuilding())

it('checks on opening, every five minutes in view, and on coming back into view; never while hidden', () => {
  const check = vi.fn()
  const fake = fakeClock()
  const stop = startChecks(check, fake.clock)
  expect(check).toHaveBeenCalledTimes(1)
  fake.tick()
  expect(check).toHaveBeenCalledTimes(2)
  fake.show(false)
  fake.tick()
  expect(check).toHaveBeenCalledTimes(2)
  fake.show(true)
  expect(check).toHaveBeenCalledTimes(3)
  stop()
  fake.tick()
  expect(check).toHaveBeenCalledTimes(3)
})

it('asks every 3D building, and shares one answer for a minute unless asked fresh', async () => {
  const load = vi.fn(async (code: string) => [code])
  await loadEveryBuilding('test', load, false, 0)
  await loadEveryBuilding('test', load, false, REUSE_FOR_MS - 1)
  expect(load).toHaveBeenCalledTimes(BUILDINGS_IN_3D.size)
  await loadEveryBuilding('test', load, true, REUSE_FOR_MS - 1)
  expect(load).toHaveBeenCalledTimes(BUILDINGS_IN_3D.size * 2)
})

it('marks a building that failed to load, without failing the others', async () => {
  const [failing] = BUILDINGS_IN_3D
  const answer = await loadEveryBuilding('test', async (code) => {
    if (code === failing) throw new ApiError('offline', 'Could not reach the server.')
    return [code]
  })
  expect(answer.find((entry) => entry.code === failing)?.items).toBeNull()
  expect(answer.filter((entry) => entry.items !== null)).toHaveLength(BUILDINGS_IN_3D.size - 1)
})
