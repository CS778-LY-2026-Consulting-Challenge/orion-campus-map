// What this browser did with each report (#296, #297, design #295): made it,
// confirmed it, thanked it or saw it. Kept in local storage by facility and
// report version, so a new report starts with nothing done. The server keeps
// only totals and cannot tell who did what (ADR 0002); this log is what stops
// one browser from thanking or counting a report twice, in every tab.
import { useSyncExternalStore } from 'react'
import { z } from 'zod'
import { safeStorage } from '../../shared/storage'

export type FeedbackDone = { own?: true; confirmed?: true; thanked?: true; seen?: true }
export type FeedbackAction = keyof FeedbackDone

const STORAGE_KEY = 'orion.reportFeedback'
/**
 * Reports kept at most, about 150 KB. Past this, reports a newer one replaced
 * go first, then ones only seen, then the oldest: so a browser that opened
 * more than this many current reports can count one of them as seen again.
 * Seen totals are not trusted (ADR 0002), so this bounded history is a known limit.
 */
export const MAX_REPORTS = 2000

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

/** The part of the Web Locks API the log uses, so tests can pass their own. */
export type Locks = { request: (name: string, callback: () => unknown) => Promise<unknown> }

const LOCK_NAME = 'orion.reportFeedback'

/** The browser's Web Locks, or null where they are missing (pages not on HTTPS or localhost). */
function browserLocks(): Locks | null {
  return typeof navigator !== 'undefined' && navigator.locks ? navigator.locks : null
}

/**
 * A log shared through storage. Every change runs under one Web Lock for the
 * whole browser, and reads storage, changes it and writes it back inside that
 * lock: two tabs claiming the same thanks at once queue, and only the first
 * succeeds. Where locks are missing, changes still re-read storage first, so
 * only tabs acting at the very same moment can both succeed. When storage
 * cannot be read or written, the log carries on in this page's memory.
 */
export function createFeedbackLog(storage: Storage | null = safeStorage(), locks: Locks | null = browserLocks()) {
  let entries = new Map<string, FeedbackDone>()
  let version = 0
  // Once a write fails, storage would hand back older marks: keep to memory from then on.
  let stored = storage !== null
  const listeners = new Set<() => void>()

  const load = () => {
    if (!stored) return
    let text: string | null
    // Storage that stops answering keeps the marks this page already has.
    try { text = storage!.getItem(STORAGE_KEY) } catch { stored = false; return }
    try {
      const parsed = storedSchema.safeParse(JSON.parse(text ?? '[]'))
      entries = new Map(parsed.success ? parsed.data : [])
    } catch { entries = new Map() }
  }
  const save = () => {
    prune(entries)
    if (stored) {
      try { storage!.setItem(STORAGE_KEY, JSON.stringify([...entries])) } catch { stored = false }
    }
    changed()
  }
  const changed = () => { version += 1; listeners.forEach((listener) => listener()) }
  /** Runs a change of the log under the browser-wide lock, where there is one. */
  const locked = async <T,>(change: () => T): Promise<T> => {
    if (!locks) return change()
    let result!: T
    await locks.request(LOCK_NAME, () => { result = change() })
    return result
  }
  const set = (facilityId: string, reportVersion: number, action: FeedbackAction, on: boolean) => {
    load()
    const id = reportId(facilityId, reportVersion)
    const done = { ...entries.get(id) }
    if (on) done[action] = true
    else delete done[action]
    entries.delete(id)
    entries.set(id, done)
    save()
  }
  load()

  return {
    get(facilityId: string, reportVersion: number): FeedbackDone {
      return entries.get(reportId(facilityId, reportVersion)) ?? {}
    },
    /** Records what this browser did, such as making or confirming a report. */
    mark: (facilityId: string, reportVersion: number, action: FeedbackAction) =>
      locked(() => set(facilityId, reportVersion, action, true)),
    /**
     * Marks an action before it is sent, unless this browser already did it,
     * in this tab or another. True when this call may send it.
     */
    claim: (facilityId: string, reportVersion: number, action: FeedbackAction) => locked(() => {
      load()
      if (entries.get(reportId(facilityId, reportVersion))?.[action]) { changed(); return false }
      set(facilityId, reportVersion, action, true)
      return true
    }),
    /** Takes back a claim that the server certainly did not count, so it can be sent again. */
    unmark: (facilityId: string, reportVersion: number, action: FeedbackAction) =>
      locked(() => set(facilityId, reportVersion, action, false)),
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
