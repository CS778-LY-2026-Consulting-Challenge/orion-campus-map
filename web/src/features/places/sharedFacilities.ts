// The building's saved facilities, shared by everyone (#146, #147). The app
// loads them when a building opens, loads them again every 30 seconds while the
// page is in view, and shows a student's own save at once.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, listFacilities, updateFacilityState } from '../../api/facilities'
import type { Facility, StateChange } from '../../shared/types'

/** How often other people's updates are fetched (#147, decided at #104). */
export const REFRESH_MS = 30_000

type Load = (signal: AbortSignal) => Promise<Facility[]>
type Save = (facilityId: string, change: StateChange, requestId: string) => Promise<Facility>

/**
 * Keeps one building's facility list. A refresh that was sent before a save
 * finished is dropped, so it cannot show the old state again over the new one.
 */
export function createFacilityFeed(load: Load, save: Save, onChange: (facilities: Facility[]) => void) {
  let facilities: Facility[] = []
  let saves = 0
  let loading: AbortController | null = null

  const show = (next: Facility[]) => {
    facilities = next
    onChange(next)
  }

  return {
    /** Loads the list again. Leaves the list as it is when the server cannot be reached; the next refresh tries again. */
    async refresh() {
      loading?.abort()
      const controller = new AbortController()
      loading = controller
      const savesAtStart = saves
      try {
        const next = await load(controller.signal)
        if (saves === savesAtStart) show(next)
      } catch (error) {
        if (controller.signal.aborted || error instanceof ApiError) return
        throw error
      }
    },

    /** Saves a state change and shows the saved facility. A failed save throws `ApiError` and changes nothing. */
    async updateState(facilityId: string, change: StateChange, requestId: string) {
      const saved = await save(facilityId, change, requestId)
      saves += 1
      show(facilities.map((facility) => facility.id === saved.id ? saved : facility))
    },

    stop() {
      loading?.abort()
    },
  }
}

/** The saved facilities of the open building, or none while no building is open. */
export function useSharedFacilities(buildingId: string | null) {
  const [facilities, setFacilities] = useState<Facility[]>([])
  const feed = useRef<ReturnType<typeof createFacilityFeed> | null>(null)

  useEffect(() => {
    if (buildingId === null) return
    const current = createFacilityFeed((signal) => listFacilities(buildingId, signal), updateFacilityState, setFacilities)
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
      setFacilities([])
    }
  }, [buildingId])

  const updateState = useCallback(async (facilityId: string, change: StateChange, requestId: string) => {
    if (!feed.current) throw new Error('No building is open')
    await feed.current.updateState(facilityId, change, requestId)
  }, [])

  return { facilities, updateState }
}
