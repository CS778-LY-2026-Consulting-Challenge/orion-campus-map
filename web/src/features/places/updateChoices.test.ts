import { expect, it, vi } from 'vitest'
import { ApiError } from '../../api/facilities'
import { saveChoice, updatedLabel, type UpdateStatus } from './updateChoices'


it('saves a choice as working and there, then reports Saved', async () => {
  const save = vi.fn().mockResolvedValue(undefined)
  const report = vi.fn<(status: UpdateStatus) => void>()

  await saveChoice('working', save, report)
  expect(save).toHaveBeenCalledWith({ condition: 'working', presence: 'present' }, expect.any(String))
  expect(report.mock.calls.map(([status]) => status)).toEqual([
    { phase: 'saving', choice: 'working' },
    { phase: 'saved', choice: 'working' },
  ])
})

it('changes only presence when a facility is not there', async () => {
  const save = vi.fn().mockResolvedValue(undefined)

  await saveChoice('absent', save, vi.fn())
  expect(save).toHaveBeenCalledWith({ presence: 'absent' }, expect.any(String))
})

it('keeps the choice when a save fails, and Retry sends the same save again', async () => {
  const save = vi.fn()
    .mockRejectedValueOnce(new ApiError('offline', 'Could not reach the server.'))
    .mockResolvedValueOnce(undefined)
  const report = vi.fn<(status: UpdateStatus) => void>()

  await saveChoice('not-working', save, report)
  const failed = report.mock.lastCall![0]
  if (failed.phase !== 'failed') throw new Error('Expected a failed save')
  expect(failed).toMatchObject({ choice: 'not-working', reason: 'Check your connection and try again.' })
  const [, firstRequestId] = save.mock.calls[0]
  expect(failed.requestId).toBe(firstRequestId)

  await saveChoice(failed.choice, save, report, failed.requestId)
  expect(save).toHaveBeenLastCalledWith({ condition: 'not-working', presence: 'present' }, firstRequestId)
  expect(report).toHaveBeenLastCalledWith({ phase: 'saved', choice: 'not-working' })
})

it('gives each new choice its own request ID', async () => {
  const save = vi.fn().mockResolvedValue(undefined)

  await saveChoice('working', save, vi.fn())
  await saveChoice('working', save, vi.fn())
  expect(save.mock.calls[0][1]).not.toBe(save.mock.calls[1][1])
})

it("shows the server's reason when it refuses a save", async () => {
  const report = vi.fn<(status: UpdateStatus) => void>()

  await saveChoice('working', vi.fn().mockRejectedValue(new ApiError('rejected', 'Too many updates. Try again in a minute.', 429)), report)
  expect(report.mock.lastCall![0]).toMatchObject({ phase: 'failed', choice: 'working', reason: 'Too many updates. Try again in a minute.' })
})

it('says when a state was updated: just now, minutes ago, then hours', () => {
  const at = '2026-12-08T01:00:00Z'
  const time = Date.parse(at)

  expect(updatedLabel(at, time + 20_000)).toBe('just now')
  expect(updatedLabel(at, time + 60_000)).toBe('1 minute ago')
  expect(updatedLabel(at, time + 59 * 60_000)).toBe('59 minutes ago')
  expect(updatedLabel(at, time + 60 * 60_000)).toBe('1 hour ago')
})

it.each([
  [23, '23 hours ago'],
  [24, '1 day ago'],
  [25, '1 day 1 hour ago'],
  [53, '2 days 5 hours ago'],
  [72, '3 days ago'],
])('shows a %s-hour-old report as %s', (hours, expected) => {
  const at = '2026-12-08T00:00:00Z'
  expect(updatedLabel(at, Date.parse(at) + hours * 60 * 60 * 1000)).toBe(expected)
})
