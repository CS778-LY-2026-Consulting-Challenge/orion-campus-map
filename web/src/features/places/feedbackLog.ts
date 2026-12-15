// What this browser did with each report (#296, #297, design #295): made it,
// confirmed it, thanked it or saw it. Kept in local storage by facility and
// report version, so a new report starts with nothing done. The server keeps
// only totals and cannot tell who did what (ADR 0002); this list is what stops
// one phone from thanking or counting a report twice.
import { z } from 'zod'
import { safeStorage } from './reportKey'

export type FeedbackDone = { own?: true; confirmed?: true; thanked?: true; seen?: true }
export type FeedbackAction = keyof FeedbackDone

const STORAGE_KEY = 'orion.reportFeedback'
/** Old reports are dropped beyond this many, oldest first. */
const MAX_REPORTS = 300

const doneSchema = z.object({ own: z.literal(true), confirmed: z.literal(true), thanked: z.literal(true), seen: z.literal(true) }).partial()
const storedSchema = z.array(z.tuple([z.string(), doneSchema]))

const reportId = (facilityId: string, reportVersion: number) => `${facilityId}:${reportVersion}`

/** A list of what was done, read once from storage. Where storage is blocked it lasts until the page closes. */
export function createFeedbackLog(storage: Storage | null = safeStorage()) {
  const entries = new Map<string, FeedbackDone>()
  try {
    const parsed = storedSchema.safeParse(JSON.parse(storage?.getItem(STORAGE_KEY) ?? '[]'))
    if (parsed.success) parsed.data.forEach(([id, done]) => entries.set(id, done))
  } catch { /* unreadable: start empty */ }

  return {
    get(facilityId: string, reportVersion: number): FeedbackDone {
      return entries.get(reportId(facilityId, reportVersion)) ?? {}
    },
    mark(facilityId: string, reportVersion: number, action: FeedbackAction) {
      const id = reportId(facilityId, reportVersion)
      const done = { ...entries.get(id), [action]: true as const }
      entries.delete(id)
      entries.set(id, done)
      while (entries.size > MAX_REPORTS) entries.delete(entries.keys().next().value!)
      try { storage?.setItem(STORAGE_KEY, JSON.stringify([...entries])) } catch { /* kept for this page only */ }
    },
  }
}

export type FeedbackLog = ReturnType<typeof createFeedbackLog>

let shared: FeedbackLog | null = null

/** The browser's one feedback log. */
export function feedbackLog(): FeedbackLog {
  shared ??= createFeedbackLog()
  return shared
}
