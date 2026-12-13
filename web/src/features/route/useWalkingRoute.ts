import { useEffect, useMemo, useState } from 'react'
import { loadWalkingPaths } from '../../map/adapter'
import { findRoute, type NoRoute, type Route, type RouteEnd, type WalkingPaths } from '../../map/walking'

/** One end of a walk as the panel shows it: a building, the student's position or a point on the map. */
export type ChosenEnd = RouteEnd & { label: string }

/**
 * A walking route being chosen (#161): its two ends, either still empty, and
 * which one the next tap on the map, building or position fills.
 */
export type RouteChoice = { from: ChosenEnd | null; to: ChosenEnd | null; picking: 'from' | 'to' }

export type WalkingRoute =
  | { status: 'loading' }
  | { status: 'failed'; retry: () => void }
  /** `result` is null until both ends are chosen. */
  | { status: 'ready'; result: Route | NoRoute | null }

/**
 * Loads the campus's paths when a route opens, by building `code` on the
 * campus, and finds the walk once both ends are chosen.
 */
export function useWalkingRoute(code: string | null, choice: RouteChoice | null): WalkingRoute | null {
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState<{ code: string; attempt: number; paths: WalkingPaths | null } | null>(null)
  useEffect(() => {
    if (code === null) return
    const controller = new AbortController()
    loadWalkingPaths(code, controller.signal).then(
      (paths) => setLoaded({ code, attempt, paths }),
      () => { if (!controller.signal.aborted) setLoaded({ code, attempt, paths: null }) },
    )
    return () => controller.abort()
  }, [code, attempt])

  const from = choice?.from ?? null
  const to = choice?.to ?? null
  return useMemo((): WalkingRoute | null => {
    if (code === null) return null
    // Another campus's paths, or a failed load of them, are not this campus's.
    if (loaded?.code !== code || loaded.attempt !== attempt) return { status: 'loading' }
    const { paths } = loaded
    if (!paths) return { status: 'failed', retry: () => setAttempt((n) => n + 1) }
    return { status: 'ready', result: from && to ? findRoute(paths, from, to) : null }
  }, [code, loaded, attempt, from, to])
}
