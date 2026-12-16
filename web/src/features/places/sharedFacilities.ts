// The building's saved facilities, shared by everyone (#146, #147). The app
// loads them when a building opens, loads them again every 30 seconds while the
// page is in view, and shows a student's own save at once.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, confirmReport, countReport, editFacility, listFacilities, removeFacility, updateFacilityState } from '../../api/facilities'
import { feedbackLog } from './feedbackLog'
import { noticeChanges } from '../saved/follows'
import { rememberUpdate } from '../saved/yourUpdates'
import { reportKey } from './reportKey'
import type { Facility, FacilityEdit, StateChange } from '../../shared/types'

/** How often other people's updates are fetched (#147, decided at #104). */
export const REFRESH_MS = 30_000

export type FacilityLoadStatus = 'loading' | 'ready' | 'failed'

type Load = (signal: AbortSignal) => Promise<Facility[]>

/** The newer of two copies of one facility, by version; the one shown when they tie. */
const newer = (shown: Facility | undefined, incoming: Facility) => shown && shown.version > incoming.version ? shown : incoming

/**
 * Keeps one building's facility list. Nothing older replaces what is shown:
 * a refresh sent before a save finished is dropped, and a facility whose
 * version is lower than the one shown is kept as shown, so a state or a place
 * never goes back.
 */
export function createFacilityFeed(load: Load, onChange: (facilities: Facility[]) => void, onStatus: (status: FacilityLoadStatus) => void = () => {}) {
  let facilities: Facility[] = []
  let hasLoaded = false
  let saves = 0
  let loading: AbortController | null = null
  let stopped = false

  // A stopped feed's list is out of date: showing it would replace the newer
  // list of the building opened again since.
  const show = (next: Facility[]) => {
    facilities = next
    if (!stopped) { onChange(next); onStatus('ready') }
  }

  const feed = {
    /** Loads the list again. Leaves the list as it is when the server cannot be reached; the next refresh tries again. */
    async refresh() {
      loading?.abort()
      const controller = new AbortController()
      loading = controller
      const savesAtStart = saves
      try {
        const next = await load(controller.signal)
        if (!controller.signal.aborted && saves === savesAtStart) {
          hasLoaded = true
          const shown = new Map(facilities.map((facility) => [facility.id, facility]))
          show(next.map((facility) => newer(shown.get(facility.id), facility)))
        }
      } catch (error) {
        if (controller.signal.aborted) return
        if (error instanceof ApiError) { if (!stopped && !hasLoaded && facilities.length === 0) onStatus('failed'); return }
        throw error
      }
    },

    /** Shows a saved report, or that a change is waiting for a check, unless a newer version is already shown. */
    acceptChange(saved: Facility) {
      saves += 1
      show(facilities.map((facility) => facility.id === saved.id ? newer(facility, saved) : facility))
    },

    /** Shows an addition at once and prevents an older refresh from hiding it. */
    acceptAddition(saved: Facility) {
      saves += 1
      const shown = facilities.find((facility) => facility.id === saved.id)
      show([...facilities.filter((facility) => facility.id !== saved.id), newer(shown, saved)])
      if (!hasLoaded && !stopped) void feed.refresh()
    },

    /** Stops loading and showing. A save already sent still finishes, but its feed shows nothing more. */
    stop() {
      stopped = true
      loading?.abort()
    },
  }
  return feed
}

/** The saved facilities of the open building, or none while no building is open. */
export function useSharedFacilities(buildingId: string | null) {
  const [snapshot, setSnapshot] = useState<{ buildingId: string | null; facilities: Facility[]; status: FacilityLoadStatus }>({ buildingId: null, facilities: [], status: 'loading' })
  const feed = useRef<ReturnType<typeof createFacilityFeed> | null>(null)

  useEffect(() => {
    if (buildingId === null) return
    const current = createFacilityFeed(
      (signal) => listFacilities(buildingId, signal),
      (facilities) => {
        setSnapshot({ buildingId, facilities, status: 'ready' })
        // Followed facilities changed by someone else become alerts (#299).
        noticeChanges(facilities, buildingId)
      },
      (status) => setSnapshot((previous) => ({ buildingId, facilities: previous.buildingId === buildingId ? previous.facilities : [], status })),
    )
    feed.current = current
    const refreshInView = () => {
      if (document.visibilityState === 'visible') void current.refresh()
    }
    void current.refresh()
    const timer = window.setInterval(refreshInView, REFRESH_MS)
    // Coming back to the page shows what changed while it was hidden.
    document.addEventListener('visibilitychange', refreshInView)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshInView)
      current.stop()
      feed.current = null
    }
  }, [buildingId])

  /**
   * Sends a change and shows its result in the list it was sent from. If the
   * building was closed and opened again while saving, its new list loads
   * again. When the facility is gone (404) or someone changed it first
   * (412), the list loads again, so the card shows what is there now.
   */
  const send = useCallback(async <T,>(change: () => Promise<T>, accept: (feed: ReturnType<typeof createFacilityFeed>, result: T) => void) => {
    const sentFrom = feed.current
    if (!sentFrom) throw new Error('No building is open')
    let result: T
    try {
      result = await change()
    } catch (error) {
      if (error instanceof ApiError && (error.status === 404 || error.status === 412)) void feed.current?.refresh()
      throw error
    }
    accept(sentFrom, result)
    if (feed.current !== sentFrom) void feed.current?.refresh()
  }, [])

  /** A report starts a new report at the next version; this phone's key for it means the phone cannot confirm it (#296). */
  const updateState = useCallback((facilityId: string, version: number, change: StateChange, requestId: string) =>
    send(async () => {
      const saved = await updateFacilityState(facilityId, version, change, requestId, reportKey(facilityId, version + 1))
      // Marked before the card shows it, so this phone never sees Confirm on its own report.
      if (saved.state.reportVersion != null) await feedbackLog().mark(saved.id, saved.state.reportVersion, 'own')
      // Listed under My updates, with how it helped (#298).
      if (buildingId !== null) rememberUpdate(saved, buildingId)
      return saved
    }, (list, saved) => list.acceptChange(saved)), [send, buildingId])

  /** "Still right?" for the shown report (#296). A newer report (412) loads the list again. */
  const confirm = useCallback((facilityId: string, reportVersion: number) =>
    send(() => confirmReport(facilityId, reportVersion, reportKey(facilityId, reportVersion)), (list, saved) => list.acceptChange(saved)), [send])

  /** Seen or thanks for the shown report (#297); then the list loads again to show the new total, this visit included. */
  const count = useCallback(async (facilityId: string, reportVersion: number, kind: 'seen' | 'thanks') => {
    try {
      await countReport(facilityId, reportVersion, kind)
    } catch (error) {
      if (error instanceof ApiError && (error.status === 404 || error.status === 412)) void feed.current?.refresh()
      throw error
    }
    void feed.current?.refresh()
  }, [])

  const edit = useCallback((facilityId: string, version: number, values: FacilityEdit, requestId: string) =>
    send(() => editFacility(facilityId, version, values, requestId), (list, saved) => list.acceptChange(saved)), [send])

  const remove = useCallback((facilityId: string, version: number, requestId: string) =>
    send(() => removeFacility(facilityId, version, requestId), (list, saved) => list.acceptChange(saved)), [send])

  const acceptAddition = useCallback((facility: Facility) => {
    const current = feed.current
    if (!current) throw new Error('No building is open')
    current.acceptAddition(facility)
  }, [])

  const retry = useCallback(() => { void feed.current?.refresh() }, [])
  const facilities = snapshot.buildingId === buildingId ? snapshot.facilities : []
  const status = snapshot.buildingId === buildingId ? snapshot.status : 'loading'
  return { facilities, status, retry, updateState, confirm, count, acceptAddition, edit, remove }
}
