import { useEffect } from 'react'
import { ApiError, listFacilities } from '../../api/facilities'
import { BUILDINGS_IN_3D } from '../../map/floor3d/diorama/styles'
import { noticeChanges, useFollows } from './follows'

/** How often followed facilities are checked while the app is open. */
const CHECK_EVERY_MS = 60_000

/**
 * Checks followed facilities when the app opens, every minute while it is in
 * view, and when it comes back into view (#299), so changes made while the
 * app was closed show too. It asks for every building that opens in 3D, not
 * only those with followed facilities, so the requests never say what is
 * followed. A failed check waits for the next one.
 */
export function useFollowWatch() {
  const following = useFollows().length > 0
  useEffect(() => {
    if (!following) return
    let controller = new AbortController()
    const check = () => {
      if (document.visibilityState !== 'visible') return
      controller.abort()
      controller = new AbortController()
      const { signal } = controller
      for (const code of BUILDINGS_IN_3D) {
        listFacilities(code, signal).then((facilities) => noticeChanges(facilities, code), (error: unknown) => {
          if (!(error instanceof ApiError) && !signal.aborted) throw error
        })
      }
    }
    check()
    const timer = window.setInterval(check, CHECK_EVERY_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [following])
}
