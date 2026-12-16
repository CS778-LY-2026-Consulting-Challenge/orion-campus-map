import { beforeEach, expect, it, vi } from 'vitest'
import type { Facility, FacilityState } from '../../shared/types'
import { feedbackLog } from '../places/feedbackLog'
import { changeDetail, changeTitle, changes, follows, markChanges, noticeChanges, toggleFollow } from './follows'

// Made-up facilities.
let next = 0
const printer = (values: Partial<FacilityState> = {}, id = 'printer'): Facility => ({
  id, type: 'printer', floorId: '315-2', roomId: null, point: [0, 0], name: 'Printer', details: null, quantity: 1, version: 4,
  state: { condition: 'working', presence: 'present', faultyCount: 0, updatedAt: '2026-12-16T01:00:00Z', reportVersion: 4, confirmations: 0, uncertain: false, ...values },
})

beforeEach(() => {
  follows().update(() => [])
  changes().update(() => [])
  next += 1
})

it('follows a facility from its current report, so only a later report is a change', () => {
  toggleFollow(printer(), '315')
  expect(noticeChanges([printer()], '315')).toEqual([])
  expect(follows().list()).toHaveLength(1)
  toggleFollow(printer(), '315')
  expect(follows().list()).toHaveLength(0)
})

it('records a new report as one change, saying how many students reported it', () => {
  toggleFollow(printer(), '315')
  const report = printer({ condition: 'not-working', faultyCount: 1, reportVersion: 6, uncertain: true, confirmations: 1 })
  noticeChanges([report], '315')
  noticeChanges([report], '315')
  expect(changes().list()).toHaveLength(1)
  const [change] = changes().list()
  expect(changeTitle(change)).toBe('Printer reported not working')
  expect(changeDetail(change)).toBe('Uncertain · 2 students reported or confirmed this')
})

it("says one student reported a first report", () => {
  toggleFollow(printer(), '315')
  noticeChanges([printer({ condition: 'not-working', faultyCount: 1, reportVersion: 5, uncertain: true })], '315')
  expect(changeDetail(changes().list()[0])).toBe('Uncertain · 1 student reported this')
})

it("does not alert for this browser's own report", async () => {
  const id = `mine-${next}`
  toggleFollow(printer({}, id), '315')
  await feedbackLog().mark(id, 5, 'own')
  noticeChanges([printer({ condition: 'not-working', faultyCount: 1, reportVersion: 5 }, id)], '315')
  expect(changes().list()).toEqual([])
  // Nor later, for the same report.
  noticeChanges([printer({ condition: 'not-working', faultyCount: 1, reportVersion: 5 }, id)], '315')
  expect(changes().list()).toEqual([])
})

it('finds a report made while the app was closed, the next time it checks', () => {
  follows().update(() => [{ facilityId: 'printer', buildingCode: '315', name: 'Printer', knownReport: 4 }])
  noticeChanges([printer({ reportVersion: 9, updatedAt: '2026-12-17T08:00:00Z' })], '315')
  expect(changes().list()).toMatchObject([{ reportVersion: 9, announced: false, read: false }])
})

it('ignores other buildings and facilities that are gone', () => {
  toggleFollow(printer(), '315')
  noticeChanges([printer({ reportVersion: 7 })], '999')
  noticeChanges([], '315')
  expect(changes().list()).toEqual([])
})

it('marks changes as alerted and as read', () => {
  toggleFollow(printer(), '315')
  noticeChanges([printer({ reportVersion: 7 })], '315')
  markChanges('announced')
  expect(changes().list()[0]).toMatchObject({ announced: true, read: false })
  markChanges('read')
  expect(changes().list()[0]).toMatchObject({ announced: true, read: true })
})

it('never sends the followed list to the server', () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  toggleFollow(printer(), '315')
  noticeChanges([printer({ reportVersion: 7 })], '315')
  expect(fetch).not.toHaveBeenCalled()
  vi.unstubAllGlobals()
})
