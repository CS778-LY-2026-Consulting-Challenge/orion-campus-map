// The building's saved facilities, shared by everyone (#146, #147). The app
// loads them when a building opens, loads them again every 30 seconds while the
// page is in view, and shows a student's own save at once.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, listFacilities, moveFacility, removeFacility, updateFacilityState } from '../../api/facilities'
import type { Facility, PickedLocation, StateChange } from '../../shared/types'

/** How often other people's updates are fetched (#147, decided at #104). */
export const REFRESH_MS = 30_000

export type FacilityLoadStatus = 'loading' | 'ready' | 'failed'

type Load = (signal: AbortSignal) => Promise<Facility[]>
type Save = (facilityId: string, change: StateChange, requestId: string) => Promise<Facility>

/**
 * Keeps one building's facility list. A refresh that was sent before a save
 * finished is dropped, so it cannot show the old state again over the new one.
 */
export function createFacilityFeed(load: Load, save: Save, onChange: (facilities: Facility[]) => void, onStatus: (status: FacilityLoadStatus) => void = () => {}) {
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
          show(next)
        }
      } catch (error) {
        if (controller.signal.aborted) return
        if (error instanceof ApiError) { if (!stopped && !hasLoaded && facilities.length === 0) onStatus('failed'); return }
        throw error
      }
    },

    /** Saves a state change and shows the saved facility. A failed save throws `ApiError` and changes nothing. */
    async updateState(facilityId: string, change: StateChange, requestId: string) {
      const saved = await save(facilityId, change, requestId)
      saves += 1
      show(facilities.map((facility) => facility.id === saved.id ? saved : facility))
    },

    /** Shows a facility saved elsewhere, such as a moved one, and prevents an older refresh from showing it as it was. */
    acceptChange(saved: Facility) {
      saves += 1
      show(facilities.map((facility) => facility.id === saved.id ? saved : facility))
    },

    /** Hides a removed facility at once and prevents an older refresh from showing it again. */
    acceptRemoval(facilityId: string) {
      saves += 1
      show(facilities.filter((facility) => facility.id !== facilityId))
    },

    /** Shows an addition at once and prevents an older refresh from hiding it. */
    acceptAddition(saved: Facility) {
      saves += 1
      show([...facilities.filter((facility) => facility.id !== saved.id), saved])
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
      (signal) => listFacilities(buildingId, signal), updateFacilityState,
      (facilities) => setSnapshot({ buildingId, facilities, status: 'ready' }),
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

  const updateState = useCallback(async (facilityId: string, change: StateChange, requestId: string) => {
    const sentFrom = feed.current
    if (!sentFrom) throw new Error('No building is open')
    await sentFrom.updateState(facilityId, change, requestId)
    // The building was closed and opened again while saving: its new list may
    // have loaded before the save, so load it again.
    if (feed.current !== sentFrom) void feed.current?.refresh()
  }, [])

  // A move or removal is shown in the list it was sent from. If the building
  // was closed and opened again while saving, its new list loads again.
  const move = useCallback(async (facilityId: string, location: PickedLocation, requestId: string) => {
    const sentFrom = feed.current
    if (!sentFrom) throw new Error('No building is open')
    sentFrom.acceptChange(await moveFacility(facilityId, location, requestId))
    if (feed.current !== sentFrom) void feed.current?.refresh()
  }, [])

  const remove = useCallback(async (facilityId: string, requestId: string) => {
    const sentFrom = feed.current
    if (!sentFrom) throw new Error('No building is open')
    await removeFacility(facilityId, requestId)
    sentFrom.acceptRemoval(facilityId)
    if (feed.current !== sentFrom) void feed.current?.refresh()
  }, [])

  const acceptAddition = useCallback((facility: Facility) => {
    const current = feed.current
    if (!current) throw new Error('No building is open')
    current.acceptAddition(facility)
  }, [])

  const retry = useCallback(() => { void feed.current?.refresh() }, [])
  const facilities = snapshot.buildingId === buildingId ? snapshot.facilities : []
  const status = snapshot.buildingId === buildingId ? snapshot.status : 'loading'
  return { facilities, status, retry, updateState, acceptAddition, move, remove }
}
