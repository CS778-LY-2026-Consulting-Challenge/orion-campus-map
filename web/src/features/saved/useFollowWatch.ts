import { useEffect } from 'react'
import { listFacilities } from '../../api/facilities'
import { loadEveryBuilding } from './everyBuilding'
import { noticeChanges, useFollows } from './follows'

/** How often followed facilities are checked while the app stays in view. */
export const CHECK_EVERY_MS = 5 * 60_000

type Clock = { every: (run: () => void, ms: number) => () => void; onVisible: (run: () => void) => () => void; visible: () => boolean }

const browserClock: Clock = {
  every: (run, ms) => { const timer = window.setInterval(run, ms); return () => window.clearInterval(timer) },
  onVisible: (run) => { document.addEventListener('visibilitychange', run); return () => document.removeEventListener('visibilitychange', run) },
  visible: () => document.visibilityState === 'visible',
}

/**
 * When to check (#299): on opening, when the app comes back into view, and
 * every five minutes while it stays in view; never while hidden. Returns a
 * function that stops the checks.
 */
export function startChecks(check: () => void, clock: Clock = browserClock): () => void {
  const run = () => { if (clock.visible()) check() }
  run()
  const stopTimer = clock.every(run, CHECK_EVERY_MS)
  const stopVisible = clock.onVisible(run)
  return () => { stopTimer(); stopVisible() }
}

/** Checks every 3D building's facilities for followed facilities that changed (#299). A failed building waits for the next check. */
export async function checkFollowed() {
  for (const { code, items } of await loadEveryBuilding('facilities', listFacilities)) {
    if (items) noticeChanges(items, code)
  }
}

/**
 * Checks followed facilities while anything is followed, so changes made while
 * the app was closed show too. Each check asks every building that opens in
 * 3D, so the requests never say what is followed.
 */
export function useFollowWatch() {
  const following = useFollows().length > 0
  useEffect(() => following ? startChecks(() => void checkFollowed()) : undefined, [following])
}
