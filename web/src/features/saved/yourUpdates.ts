// "My updates" (#298): the reports this browser sent, so a student can see
// how often each was seen, confirmed and thanked. No account is needed; the
// list never leaves the browser, and clearing browser data loses it.
import { z } from 'zod'
import type { Facility } from '../../shared/types'
import { reportSummary } from '../places/updateChoices'
import { sharedLocalList, useLocalList } from './localList'

const yourUpdateSchema = z.object({
  facilityId: z.string().min(1),
  /** The facility version at which the report was made: which totals are its own. */
  reportVersion: z.number().int().min(1),
  buildingCode: z.string().min(1),
  name: z.string(),
  /** What the report said, such as "Working" or "Not working". */
  headline: z.string(),
  at: z.string(),
})

export type YourUpdate = z.infer<typeof yourUpdateSchema>

/** Reports kept at most; the oldest go first. */
export const MAX_UPDATES = 100

export const yourUpdates = sharedLocalList('orion.myUpdates', yourUpdateSchema, MAX_UPDATES)

/** Adds a report this browser just saved. A report already listed is listed once. */
export function rememberUpdate(saved: Facility, buildingCode: string) {
  const reportVersion = saved.state.reportVersion
  if (reportVersion == null || saved.state.updatedAt === null) return
  const update: YourUpdate = {
    facilityId: saved.id, reportVersion, buildingCode, name: saved.name,
    headline: reportSummary(saved).headline, at: saved.state.updatedAt,
  }
  yourUpdates().update((list) => [update, ...list.filter((other) => !(other.facilityId === saved.id && other.reportVersion === reportVersion))])
}

export const useYourUpdates = () => useLocalList(yourUpdates())
