import { useEffect, useMemo, useState } from 'react'
import { loadIndoorPaths } from '../../map/adapter'
import { findIndoorRoute, landmarksOf, placeChoices, type IndoorEnd, type IndoorPaths, type IndoorRoute, type NoIndoorRoute } from '../../map/indoorRoute'
import type { BuildingData, Facility } from '../../shared/types'

/** One end of a walk inside, as the sheet shows it. */
export type IndoorEndChoice = IndoorEnd & { label: string }

/**
 * A walk in the open building: its two ends, either still empty, and which one
 * the next choice fills. No position is known indoors, so each end is chosen by
 * hand: a room or spot tapped on a floor, a room found by code or name, or one
 * of the entrances, lifts and stairs of the floor in view (`floorId`). The ends
 * can be on different floors; `avoidStairs` keeps the walk off stairs and steps.
 */
export type IndoorChoice = { floorId: string; from: IndoorEndChoice | null; to: IndoorEndChoice | null; picking: 'from' | 'to'; avoidStairs: boolean }

export type IndoorRouteView =
  | { status: 'loading' }
  | { status: 'failed'; retry: () => void }
  | {
    status: 'ready'
    /** The entrances of the floor in view, and its lift and stairs nearest the other end, ready to choose. */
    places: IndoorEndChoice[]
    /** Null until both ends are chosen. */
    result: IndoorRoute | NoIndoorRoute | null
  }

/**
 * Loads the building's paths when a walk inside opens, and finds the walk between its ends,
 * naming the rooms and the team's `facilities` it turns beside.
 */
export function useIndoorRoute(building: BuildingData | null, facilities: Facility[], choice: IndoorChoice | null): IndoorRouteView | null {
  const code = choice && building ? building.building.code : null
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState<{ code: string; attempt: number; paths: IndoorPaths | null } | null>(null)
  useEffect(() => {
    if (code === null) return
    const controller = new AbortController()
    loadIndoorPaths(code, controller.signal).then(
      (paths) => setLoaded({ code, attempt, paths }),
      () => { if (!controller.signal.aborted) setLoaded({ code, attempt, paths: null }) },
    )
    return () => controller.abort()
  }, [code, attempt])

  const floorId = choice?.floorId ?? null
  const from = choice?.from ?? null
  const to = choice?.to ?? null
  const picking = choice?.picking ?? 'from'
  const avoidStairs = choice?.avoidStairs ?? false
  const rooms = building?.rooms
  const landmarks = useMemo(() => (rooms ? landmarksOf(rooms, facilities) : []), [rooms, facilities])
  return useMemo((): IndoorRouteView | null => {
    if (code === null || floorId === null) return null
    if (loaded?.code !== code || loaded.attempt !== attempt) return { status: 'loading' }
    const { paths } = loaded
    if (!paths) return { status: 'failed', retry: () => setAttempt((n) => n + 1) }
    // The lift and stairs nearest the other end, or else the middle of the floor's paths.
    const other = picking === 'from' ? to : from
    const onFloor = paths.points.filter((_, i) => paths.floors[i] === floorId)
    const middle = onFloor.length ? onFloor[Math.floor(onFloor.length / 2)] : null
    const near = other && 'point' in other ? other.point : other && 'place' in other ? paths.points[paths.places[other.place].point] : middle
    const places = near ? placeChoices(paths, floorId, near) : []
    return { status: 'ready', places, result: from && to ? findIndoorRoute(paths, from, to, { avoidStairs, landmarks }) : null }
  }, [code, floorId, loaded, attempt, from, to, picking, avoidStairs, landmarks])
}
