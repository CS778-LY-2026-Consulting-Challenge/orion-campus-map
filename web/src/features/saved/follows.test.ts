import { beforeEach, expect, it, vi } from 'vitest'
import type { Facility, FacilityState } from '../../shared/types'
import { feedbackLog } from '../places/feedbackLog'
import { changeDetail, changeTitle, changes, claimAlerts, followStatus, follows, knowOwnReport, markRead, MAX_FOLLOWS, noticeChanges, THIS_PAGE, toggleFollow, unfollow, whileSaving } from './follows'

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

it('records a new report that says something else as one change, saying how many students reported it', () => {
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
  follows().update(() => [{ facilityId: 'printer', buildingCode: '315', name: 'Printer', knownReport: 4, knownHeadline: 'Working' }])
  noticeChanges([printer({ condition: 'not-working', faultyCount: 1, reportVersion: 9, updatedAt: '2026-12-17T08:00:00Z' })], '315')
  expect(changes().list()).toMatchObject([{ reportVersion: 9, announced: false, read: false }])
})

it('ignores other buildings and facilities that are gone', () => {
  toggleFollow(printer(), '315')
  noticeChanges([printer({ condition: 'not-working', faultyCount: 1, reportVersion: 7 })], '999')
  noticeChanges([], '315')
  expect(changes().list()).toEqual([])
})

it('claims new changes for this page once, and marks them read', () => {
  toggleFollow(printer(), '315')
  noticeChanges([printer({ condition: 'not-working', faultyCount: 1, reportVersion: 7 })], '315')
  claimAlerts()
  expect(changes().list()[0]).toMatchObject({ announced: true, announcedIn: THIS_PAGE, read: false })
  // Already claimed: another page claiming later does not take it over.
  changes().update((list) => list.map((change) => ({ ...change, announcedIn: 'another-tab' })))
  claimAlerts()
  expect(changes().list()[0].announcedIn).toBe('another-tab')
  markRead()
  expect(changes().list()[0]).toMatchObject({ read: true })
})

it('moves on quietly when a new report says the same, and alerts when it says something else', () => {
  toggleFollow(printer(), '315')
  noticeChanges([printer({ reportVersion: 5 })], '315')
  expect(changes().list()).toEqual([])
  expect(follows().list()[0]).toMatchObject({ knownReport: 5, knownHeadline: 'Working' })
  noticeChanges([printer({ condition: 'not-working', faultyCount: 1, reportVersion: 6 })], '315')
  expect(changes().list()).toHaveLength(1)
})

it('skips a facility while this page saves a report for it, so its own report never alerts', async () => {
  toggleFollow(printer(), '315')
  const mine = printer({ condition: 'not-working', faultyCount: 1, reportVersion: 5 })
  await whileSaving('printer', async () => {
    // A check lands after the server saved the report, before the browser recorded it as its own.
    noticeChanges([mine], '315')
    knowOwnReport(mine)
  })
  noticeChanges([mine], '315')
  expect(changes().list()).toEqual([])
})

it('refuses a follow past the limit instead of dropping an old one', () => {
  follows().update(() => Array.from({ length: MAX_FOLLOWS }, (_, i) => ({ facilityId: `f-${i}`, buildingCode: '315', name: 'X', knownReport: null, knownHeadline: null })))
  expect(toggleFollow(printer(), '315')).toBe('full')
  expect(follows().list()).toHaveLength(MAX_FOLLOWS)
  expect(follows().list().some((follow) => follow.facilityId === 'f-0')).toBe(true)
})

it('unfollows from the stored follow alone, so a facility that is gone can be unfollowed', () => {
  toggleFollow(printer(), '315')
  const [follow] = follows().list()
  expect(followStatus(follow, [{ code: '315', items: [] }])).toEqual({ kind: 'gone' })
  expect(followStatus(follow, [{ code: '315', items: null }])).toEqual({ kind: 'unknown' })
  expect(followStatus(follow, null)).toEqual({ kind: 'loading' })
  unfollow('printer')
  expect(follows().list()).toEqual([])
})

it('never sends the followed list to the server', () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  toggleFollow(printer(), '315')
  noticeChanges([printer({ condition: 'not-working', faultyCount: 1, reportVersion: 7 })], '315')
  expect(fetch).not.toHaveBeenCalled()
  vi.unstubAllGlobals()
})

it('treats a newer report, then an older answer, as one change, and keeps the follow on the newer report', () => {
  const older = printer()
  toggleFollow(older, '315')
  noticeChanges([printer({ condition: 'not-working', faultyCount: 1, reportVersion: 6 })], '315')
  // A check within a minute reuses the shared answer from before the new report.
  noticeChanges([older], '315')
  expect(changes().list()).toHaveLength(1)
  expect(follows().list()[0]).toMatchObject({ knownReport: 6, knownHeadline: 'Not working' })
})

it("never alerts an older answer after this browser's own report", () => {
  const older = printer()
  toggleFollow(older, '315')
  knowOwnReport(printer({ condition: 'not-working', faultyCount: 1, reportVersion: 6 }))
  noticeChanges([older], '315')
  expect(changes().list()).toEqual([])
  expect(follows().list()[0].knownReport).toBe(6)
})
