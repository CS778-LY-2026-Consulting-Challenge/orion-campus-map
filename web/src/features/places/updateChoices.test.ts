import { expect, it, vi } from 'vitest'
import { ApiError } from '../../api/facilities'
import type { Facility } from '../../shared/types'
import { reportFor, reportSummary, saveReport, updatedLabel, type UpdateStatus } from './updateChoices'

it('turns each answer into one of the three reports', () => {
  expect(reportFor('working', 3)).toEqual({ condition: 'working', presence: 'present', faultyCount: 0 })
  expect(reportFor('not-working', 3)).toEqual({ condition: 'not-working', presence: 'present', faultyCount: 3 })
  expect(reportFor('absent', 3)).toEqual({ condition: 'unknown', presence: 'absent', faultyCount: null })
})

it('saves a report from the version shown, then reports Saved', async () => {
  const save = vi.fn().mockResolvedValue(undefined)
  const report = vi.fn<(status: UpdateStatus) => void>()

  await saveReport(reportFor('working', 0), 4, save, report)
  expect(save).toHaveBeenCalledWith({ condition: 'working', presence: 'present', faultyCount: 0 }, 4, expect.any(String))
  expect(report.mock.calls.map(([status]) => status)).toEqual([{ phase: 'saving' }, { phase: 'saved' }])
})

it('keeps the report, version and request ID when no answer came, and Retry sends the same save', async () => {
  const save = vi.fn()
    .mockRejectedValueOnce(new ApiError('offline', 'Could not reach the server.'))
    .mockResolvedValueOnce(undefined)
  const report = vi.fn<(status: UpdateStatus) => void>()
  const change = reportFor('not-working', 2)

  await saveReport(change, 4, save, report)
  const failed = report.mock.lastCall![0]
  if (failed.phase !== 'failed') throw new Error('Expected a failed save')
  expect(failed).toMatchObject({ change, version: 4, retry: true, reason: 'Check your connection and try again.' })
  const [, , firstRequestId] = save.mock.calls[0]
  expect(failed.requestId).toBe(firstRequestId)

  await saveReport(failed.change, failed.version, save, report, failed.requestId)
  expect(save).toHaveBeenLastCalledWith(change, 4, firstRequestId)
  expect(report).toHaveBeenLastCalledWith({ phase: 'saved' })
})

it('gives each new report its own request ID', async () => {
  const save = vi.fn().mockResolvedValue(undefined)

  await saveReport(reportFor('working', 0), 1, save, vi.fn())
  await saveReport(reportFor('working', 0), 1, save, vi.fn())
  expect(save.mock.calls[0][2]).not.toBe(save.mock.calls[1][2])
})

it("shows the server's reason, and does not offer the same save again, when someone else changed it first", async () => {
  const report = vi.fn<(status: UpdateStatus) => void>()
  const refused = new ApiError('rejected', 'Someone else changed this facility just now. Check what it shows now, then save again.', 412)

  await saveReport(reportFor('working', 0), 1, vi.fn().mockRejectedValue(refused), report)
  expect(report.mock.lastCall![0]).toMatchObject({ phase: 'failed', retry: false, reason: refused.message })
})

// Made-up test data.
const group = (state: Facility['state'], quantity = 8): Facility => ({
  id: 'mw', type: 'microwave', floorId: 'T1-1', roomId: null, point: [0, 0], name: 'Microwave', details: null, quantity, version: 1, state,
})

it('says what the latest report found in a group, without claiming the rest work', () => {
  const at = '2026-12-09T01:00:00Z'
  expect(reportSummary(group({ condition: 'not-working', presence: 'present', faultyCount: 2, updatedAt: at })))
    .toEqual({ headline: '2 of 8 not working', rest: 'The rest are not confirmed' })
  expect(reportSummary(group({ condition: 'working', presence: 'present', faultyCount: 0, updatedAt: at })).headline).toBe('All 8 working')
  expect(reportSummary(group({ condition: 'unknown', presence: 'absent', faultyCount: null, updatedAt: at })).headline).toBe('None found here')
  expect(reportSummary(group({ condition: 'unknown', presence: 'present', faultyCount: null, updatedAt: null })).headline).toBe('Usage not checked yet')
  // Saved before counts existed.
  expect(reportSummary(group({ condition: 'not-working', presence: 'present', faultyCount: null, updatedAt: at })).headline).toBe('Some not working')
  expect(reportSummary(group({ condition: 'not-working', presence: 'present', faultyCount: 1, updatedAt: at }, 1)).headline).toBe('Not working')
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

it('distinguishes confirmed partial availability, unchecked units and a completely faulty group', () => {
  const at = '2026-12-09T01:00:00Z'
  expect(reportSummary(group({ condition: 'partial', presence: 'present', workingCount: 6, faultyCount: 2, updatedAt: at })))
    .toEqual({ headline: 'Partly available · 6 of 8 working', rest: '2 not working' })
  expect(reportSummary(group({ condition: 'partial', presence: 'present', workingCount: 6, faultyCount: 0, updatedAt: at })))
    .toEqual({ headline: 'Partly available · 6 of 8 working', rest: '2 not checked' })
  expect(reportSummary(group({ condition: 'not-working', presence: 'present', faultyCount: 8, updatedAt: at })))
    .toEqual({ headline: 'None of the 8 working', rest: null })
})
