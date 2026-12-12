import { useEffect, useMemo, useState } from 'react'
import { loadWalkingPaths } from '../../map/adapter'
import { findRoute, type NoRoute, type Route, type RouteStart, type WalkingPaths } from '../../map/walking'

/** A walking route being chosen (#161): to building `to`, from `start` once it is chosen on the map. */
export type RouteChoice = { to: string; start: RouteStart | null }

export type WalkingRoute =
  | { status: 'loading' }
  | { status: 'failed'; retry: () => void }
  /** `result` is null until a start is chosen, unless the building has no entrance on the paths. */
  | { status: 'ready'; result: Route | NoRoute | null }

/** Loads the campus's paths when a route opens, and finds the route once its start is chosen. */
export function useWalkingRoute(choice: RouteChoice | null): WalkingRoute | null {
  const to = choice?.to ?? null
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState<{ to: string; attempt: number; paths: WalkingPaths | null } | null>(null)
  useEffect(() => {
    if (to === null) return
    const controller = new AbortController()
    loadWalkingPaths(to, controller.signal).then(
      (paths) => setLoaded({ to, attempt, paths }),
      () => { if (!controller.signal.aborted) setLoaded({ to, attempt, paths: null }) },
    )
    return () => controller.abort()
  }, [to, attempt])

  const start = choice?.start ?? null
  return useMemo((): WalkingRoute | null => {
    if (to === null) return null
    if (loaded?.to !== to || loaded.attempt !== attempt) return { status: 'loading' }
    const { paths } = loaded
    if (!paths) return { status: 'failed', retry: () => setAttempt((n) => n + 1) }
    // Known before a start is chosen: the building has no entrance on the paths.
    if (!paths.doors.some((d) => d.code === to)) return { status: 'ready', result: { found: false, reason: 'no-doors' } }
    return { status: 'ready', result: start ? findRoute(paths, start, to) : null }
  }, [to, start, loaded, attempt])
}
