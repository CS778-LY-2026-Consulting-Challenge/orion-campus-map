// What this browser did with each report (#296, #297, design #295): made it,
// confirmed it, thanked it or saw it. Kept in local storage by facility and
// report version, so a new report starts with nothing done. The server keeps
// only totals and cannot tell who did what (ADR 0002); this log is what stops
// one browser from thanking or counting a report twice, in every tab.
import { useSyncExternalStore } from 'react'
import { z } from 'zod'
import { safeStorage } from './reportKey'

export type FeedbackDone = { own?: true; confirmed?: true; thanked?: true; seen?: true }
export type FeedbackAction = keyof FeedbackDone

const STORAGE_KEY = 'orion.reportFeedback'
/** Reports kept at most. Past this, obsolete reports go first, then ones only seen, then the oldest. */
export const MAX_REPORTS = 500

const doneSchema = z.object({ own: z.literal(true), confirmed: z.literal(true), thanked: z.literal(true), seen: z.literal(true) }).partial()
const storedSchema = z.array(z.tuple([z.string(), doneSchema]))

const reportId = (facilityId: string, reportVersion: number) => `${facilityId}:${reportVersion}`

/** "facility:5" → ['facility', 5]. Facility IDs are UUIDs, so the last colon splits them. */
function splitId(id: string): [string, number] {
  const at = id.lastIndexOf(':')
  return [id.slice(0, at), Number(id.slice(at + 1))]
}

/**
 * Drops entries until the log fits: first reports a newer report of the same
 * facility replaced (nothing can be sent for them any more), then reports only
 * seen, then the oldest. A current report's own or thanked mark goes last.
 */
function prune(entries: Map<string, FeedbackDone>) {
  if (entries.size <= MAX_REPORTS) return
  const newest = new Map<string, number>()
  for (const id of entries.keys()) {
    const [facility, version] = splitId(id)
    newest.set(facility, Math.max(newest.get(facility) ?? 0, version))
  }
  const obsolete = (id: string) => { const [facility, version] = splitId(id); return version < newest.get(facility)! }
  const seenOnly = (id: string) => { const done = entries.get(id)!; return !done.own && !done.thanked && !done.confirmed }
  for (const drop of [obsolete, seenOnly, () => true]) {
    for (const id of [...entries.keys()]) {
      if (entries.size <= MAX_REPORTS) return
      if (drop(id)) entries.delete(id)
    }
  }
}

/**
 * A log shared through storage. Every change reads storage first and writes
 * back at once, so two tabs add to one log instead of overwriting each other.
 * Where storage is blocked it lasts until the page closes.
 */
export function createFeedbackLog(storage: Storage | null = safeStorage()) {
  let entries = new Map<string, FeedbackDone>()
  let version = 0
  const listeners = new Set<() => void>()

  const load = () => {
    if (!storage) return
    try {
      const parsed = storedSchema.safeParse(JSON.parse(storage.getItem(STORAGE_KEY) ?? '[]'))
      entries = new Map(parsed.success ? parsed.data : [])
    } catch { entries = new Map() }
  }
  const save = () => {
    prune(entries)
    try { storage?.setItem(STORAGE_KEY, JSON.stringify([...entries])) } catch { /* kept for this page only */ }
    changed()
  }
  const changed = () => { version += 1; listeners.forEach((listener) => listener()) }
  const mark = (facilityId: string, reportVersion: number, action: FeedbackAction) => {
    load()
    const id = reportId(facilityId, reportVersion)
    const done = { ...entries.get(id), [action]: true as const }
    entries.delete(id)
    entries.set(id, done)
    save()
  }
  load()

  return {
    get(facilityId: string, reportVersion: number): FeedbackDone {
      return entries.get(reportId(facilityId, reportVersion)) ?? {}
    },
    mark,
    /**
     * Marks an action before it is sent, unless this browser already did it,
     * in this tab or another. True when this call may send it.
     */
    claim(facilityId: string, reportVersion: number, action: FeedbackAction): boolean {
      load()
      if (entries.get(reportId(facilityId, reportVersion))?.[action]) { changed(); return false }
      mark(facilityId, reportVersion, action)
      return true
    },
    /** Takes back a claim that the server certainly did not count, so it can be sent again. */
    unmark(facilityId: string, reportVersion: number, action: FeedbackAction) {
      load()
      const id = reportId(facilityId, reportVersion)
      const rest = { ...entries.get(id) }
      delete rest[action]
      entries.set(id, rest)
      save()
    },
    /** Reads storage again, after another tab changed it. */
    sync() { load(); changed() },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    /** Changes whenever the log does; for `useSyncExternalStore`. */
    snapshot: () => version,
  }
}

export type FeedbackLog = ReturnType<typeof createFeedbackLog>

let shared: FeedbackLog | null = null

/** The browser's one feedback log, kept in step with other tabs. */
export function feedbackLog(): FeedbackLog {
  if (!shared) {
    const log = createFeedbackLog()
    shared = log
    if (typeof window !== 'undefined') window.addEventListener('storage', (event) => { if (event.key === STORAGE_KEY) log.sync() })
  }
  return shared
}

/** What this browser did with one report, updated when any tab changes it. */
export function useFeedback(facilityId: string, reportVersion: number | null): FeedbackDone {
  const log = feedbackLog()
  useSyncExternalStore(log.subscribe, log.snapshot, log.snapshot)
  return reportVersion === null ? {} : log.get(facilityId, reportVersion)
}
