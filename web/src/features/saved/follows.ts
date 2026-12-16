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

const followSchema = z.object({
  facilityId: z.string().min(1),
  buildingCode: z.string().min(1),
  name: z.string(),
  /** The report this browser last knew of; a different one is a change. Null before anyone reported. */
  knownReport: z.number().int().nullable(),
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
  /** Shown as an alert already, so it never alerts twice. */
  announced: z.boolean(),
  /** Seen in Changes. */
  read: z.boolean(),
})

export type Follow = z.infer<typeof followSchema>
export type FacilityChange = z.infer<typeof changeSchema>

export const follows = sharedLocalList('orion.follows', followSchema, 100)
export const changes = sharedLocalList('orion.changes', changeSchema, 50)

export const useFollows = () => useLocalList(follows())
export const useChanges = () => useLocalList(changes())

export function isFollowed(facilityId: string) {
  return follows().list().some((follow) => follow.facilityId === facilityId)
}

/** Follows a facility from its current report, so only later reports are changes; or stops following it. */
export function toggleFollow(facility: Facility, buildingCode: string) {
  follows().update((list) => list.some((follow) => follow.facilityId === facility.id)
    ? list.filter((follow) => follow.facilityId !== facility.id)
    : [{ facilityId: facility.id, buildingCode, name: facility.name, knownReport: shownReport(facility) }, ...list])
}

/**
 * Compares followed facilities with what the server lists now, and records a
 * change for each new report: once per report, never for a report this
 * browser made, and also for reports made while the app was closed. Returns
 * the changes found.
 */
export function noticeChanges(facilities: readonly Facility[], buildingCode: string): FacilityChange[] {
  const found: FacilityChange[] = []
  const log = feedbackLog()
  follows().update((list) => list.map((follow) => {
    if (follow.buildingCode !== buildingCode) return follow
    const facility = facilities.find((item) => item.id === follow.facilityId)
    const report = facility ? shownReport(facility) : null
    if (!facility || report === null || report === follow.knownReport) return follow
    if (!log.get(facility.id, report).own) {
      found.push({
        facilityId: facility.id, buildingCode, reportVersion: report, name: facility.name,
        headline: reportSummary(facility).headline, uncertain: facility.state.uncertain === true,
        students: 1 + (facility.state.confirmations ?? 0), at: facility.state.updatedAt!, announced: false, read: false,
      })
    }
    return { ...follow, name: facility.name, knownReport: report }
  }))
  if (found.length) {
    changes().update((list) => [
      ...found.filter((change) => !list.some((other) => other.facilityId === change.facilityId && other.reportVersion === change.reportVersion)),
      ...list,
    ])
  }
  return found
}

/** Marks changes as alerted, or as read in Changes. */
export function markChanges(field: 'announced' | 'read', which: (change: FacilityChange) => boolean = () => true) {
  changes().update((list) => list.map((change) => which(change) && !change[field] ? { ...change, [field]: true } : change))
}

/** "Printer reported not working". */
export const changeTitle = (change: FacilityChange) => `${change.name} reported ${change.headline.toLowerCase()}`

/** "Uncertain · 1 student reported this". */
export const changeDetail = (change: FacilityChange) =>
  `${change.uncertain ? 'Uncertain · ' : ''}${change.students === 1 ? '1 student reported this' : `${change.students} students reported or confirmed this`}`
