// Following facilities (#299): a student follows a facility and is told in
// the app when someone reports a change, such as Working to Not working.
// The followed list and the changes stay in this browser and are never sent
// to the server; keeping them on an account is #332.
import { z } from 'zod'
import type { Facility } from '../../shared/types'
import { feedbackLog } from '../places/feedbackLog'
import { shownReport } from '../places/reportStanding'
import { reportSummary } from '../places/updateChoices'
import { sharedLocalList, useLocalList } from './localList'
import { sameReport, type ReportRef } from './reports'
import type { PerBuilding } from './everyBuilding'

const followSchema = z.object({
  facilityId: z.string().min(1),
  buildingCode: z.string().min(1),
  name: z.string(),
  /** The report this browser last knew of. Null before anyone reported. */
  knownReport: z.number().int().nullable(),
  /** What that report said, such as "Working"; a report that says something else is a change. */
  knownHeadline: z.string().nullable().default(null),
})

const changeSchema = z.object({
  facilityId: z.string().min(1),
  buildingCode: z.string().min(1),
  /** The report that made the change: one change per report, however often it is seen. */
  reportVersion: z.number().int().min(1),
  name: z.string(),
  headline: z.string(),
  uncertain: z.boolean(),
  /** Students who reported or confirmed it when the change was found (#296). */
  students: z.number().int().min(1),
  at: z.string(),
  /** Shown as an alert already, in some tab, so it never alerts twice. */
  announced: z.boolean(),
  /** The page that showed the alert: only that page shows it. */
  announcedIn: z.string().nullable().default(null),
  /** Seen in Changes. */
  read: z.boolean(),
})

export type Follow = z.infer<typeof followSchema>
export type FacilityChange = z.infer<typeof changeSchema>

/** Facilities followed at most. Following one more is refused, never dropping an old one. */
export const MAX_FOLLOWS = 100

export const follows = sharedLocalList('orion.follows', followSchema, MAX_FOLLOWS)
export const changes = sharedLocalList('orion.changes', changeSchema, 50)

export const useFollows = () => useLocalList(follows())
export const useChanges = () => useLocalList(changes())

/** This page, so an alert claimed here is shown here and nowhere else. */
export const THIS_PAGE = Math.random().toString(36).slice(2)

/** Follows a facility from its current report, so only a later, different report is a change; or stops following it. */
export function toggleFollow(facility: Facility, buildingCode: string): 'followed' | 'unfollowed' | 'full' {
  const list = follows().list()
  if (list.some((follow) => follow.facilityId === facility.id)) { unfollow(facility.id); return 'unfollowed' }
  if (list.length >= MAX_FOLLOWS) return 'full'
  const report = shownReport(facility)
  follows().update((items) => [{
    facilityId: facility.id, buildingCode, name: facility.name,
    knownReport: report, knownHeadline: report === null ? null : reportSummary(facility).headline,
  }, ...items])
  return 'followed'
}

/** Stops following, from the stored follow alone: it works for a facility that is gone too. */
export function unfollow(facilityId: string) {
  follows().update((list) => list.filter((follow) => follow.facilityId !== facilityId))
}

// Facilities this page is saving a report for: a check meanwhile could see the
// new report before it is marked as this browser's own.
const saving = new Set<string>()

/** Runs a save of a report, with follow checks skipping that facility until it is recorded. */
export async function whileSaving<T>(facilityId: string, save: () => Promise<T>): Promise<T> {
  saving.add(facilityId)
  try { return await save() } finally { saving.delete(facilityId) }
}

/** After this browser's own report: the follow moves to it, so it never becomes a change. */
export function knowOwnReport(saved: Facility) {
  const report = shownReport(saved)
  follows().update((list) => list.map((follow) => follow.facilityId === saved.id
    ? { ...follow, knownReport: report, knownHeadline: report === null ? null : reportSummary(saved).headline }
    : follow))
}

/**
 * Compares followed facilities with what the server lists now. A new report
 * that says something different (Working to Not working, or fixed) becomes a
 * change: once per report, never for this browser's own report, and also for
 * reports made while the app was closed. A report that says the same moves
 * the follow on quietly; one no newer than the known report, from an older
 * list, is ignored. Returns the changes found.
 */
export function noticeChanges(facilities: readonly Facility[], buildingCode: string): FacilityChange[] {
  const found: FacilityChange[] = []
  const log = feedbackLog()
  follows().update((list) => list.map((follow) => {
    if (follow.buildingCode !== buildingCode || saving.has(follow.facilityId)) return follow
    const facility = facilities.find((item) => item.id === follow.facilityId)
    const report = facility ? shownReport(facility) : null
    const updatedAt = facility?.state.updatedAt ?? null
    // Report versions only grow: a report no newer than the known one comes from an older answer, and is skipped.
    if (!facility || report === null || updatedAt === null || (follow.knownReport !== null && report <= follow.knownReport)) return follow
    const headline = reportSummary(facility).headline
    if (!log.get(facility.id, report).own && headline !== follow.knownHeadline) {
      found.push({
        facilityId: facility.id, buildingCode, reportVersion: report, name: facility.name, headline,
        uncertain: facility.state.uncertain === true, students: 1 + (facility.state.confirmations ?? 0),
        at: updatedAt, announced: false, announcedIn: null, read: false,
      })
    }
    return { ...follow, name: facility.name, knownReport: report, knownHeadline: headline }
  }))
  if (found.length) changes().update((list) => [...found.filter((change) => !list.some(sameReport(change))), ...list])
  return found
}

/**
 * Claims the changes no page has alerted yet for this page. Storage is read
 * again first, so a change another tab already claimed is not shown twice.
 */
export function claimAlerts() {
  changes().update((list) => list.map((change) => change.announced ? change : { ...change, announced: true, announcedIn: THIS_PAGE }))
}

/** Marks changes as read in Changes. */
export function markRead(which: (change: FacilityChange) => boolean = () => true) {
  changes().update((list) => list.map((change) => which(change) && !change.read ? { ...change, read: true } : change))
}

/** "Printer reported not working". */
export const changeTitle = (change: FacilityChange) => `${change.name} reported ${change.headline.toLowerCase()}`

/** "Uncertain · 1 student reported this". */
export const changeDetail = (change: FacilityChange) =>
  `${change.uncertain ? 'Uncertain · ' : ''}${change.students === 1 ? '1 student reported this' : `${change.students} students reported or confirmed this`}`

export const changeKey = (change: ReportRef) => `${change.facilityId}:${change.reportVersion}`

export type FollowStatus = { kind: 'loading' } | { kind: 'unknown' } | { kind: 'gone' } | { kind: 'listed'; facility: Facility }

/** What is known of a followed facility: listed, gone from a building that loaded, or not known yet. */
export function followStatus(follow: Follow, loaded: PerBuilding<Facility> | null): FollowStatus {
  if (!loaded) return { kind: 'loading' }
  const building = loaded.find((entry) => entry.code === follow.buildingCode)
  if (!building?.items) return { kind: 'unknown' }
  const facility = building.items.find((item) => item.id === follow.facilityId)
  return facility ? { kind: 'listed', facility } : { kind: 'gone' }
}
