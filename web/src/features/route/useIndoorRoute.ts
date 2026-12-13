import { useEffect, useMemo, useState } from 'react'
import { loadIndoorPaths } from '../../map/adapter'
import { findIndoorRoute, placeChoices, type IndoorEnd, type IndoorPaths, type IndoorRoute, type NoIndoorRoute } from '../../map/indoorRoute'
import type { BuildingData, Facility, MapSelection } from '../../shared/types'

/**
 * A walk on its floor to or from the selected room or facility (`place`).
 * `other` is the walk's other end, once chosen; `reverse` walks from the place
 * instead of to it; `picking` while a room or spot on the floor is being tapped.
 */
export type IndoorChoice = { place: NonNullable<MapSelection>; other: IndoorEnd | null; reverse: boolean; picking: boolean }

export type IndoorRouteView =
  | { status: 'loading' }
  | { status: 'failed'; retry: () => void }
  | {
    status: 'ready'
    /** The entrances, lift and stairs offered as the other end, and whether a walk on the floor joins each to the place. */
    choices: { place: number; label: string; found: boolean }[]
    /** The other end used: the one chosen, or else the first offered place that a walk joins (none while tapping). */
    other: IndoorEnd | null
    result: IndoorRoute | NoIndoorRoute | null
  }

/** Loads the building's paths when a walk inside opens, and finds the walk between its two ends. */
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

  const selection = choice?.place ?? null
  const place = useMemo((): IndoorEnd | null => {
    if (!selection || !building) return null
    if (selection.kind === 'room') {
      const room = building.rooms.find((r) => r.id === selection.id)
      return room ? { floorId: room.floorId, shape: room.shape, point: room.point, name: room.name, room: true } : null
    }
    const facility = facilities.find((f) => f.id === selection.id)
    return facility ? { floorId: facility.floorId, shape: null, point: facility.point, name: facility.name, room: false } : null
  }, [selection, building, facilities])

  const chosen = choice?.other ?? null
  const reverse = choice?.reverse ?? false
  const picking = choice?.picking ?? false
  return useMemo((): IndoorRouteView | null => {
    if (code === null || !place || !('floorId' in place)) return null
    if (loaded?.code !== code || loaded.attempt !== attempt) return { status: 'loading' }
    const { paths } = loaded
    if (!paths) return { status: 'failed', retry: () => setAttempt((n) => n + 1) }
    const floorId = place.floorId
    const walk = (other: IndoorEnd) => (reverse ? findIndoorRoute(paths, place, other, floorId) : findIndoorRoute(paths, other, place, floorId))
    const choices = placeChoices(paths, floorId, place.point).map((c) => ({ ...c, found: walk({ place: c.place }).found }))
    const first = choices.find((c) => c.found)
    // While a room or spot is being tapped, there is no walk until it is tapped.
    const other = chosen ?? (first && !picking ? { place: first.place } : null)
    return { status: 'ready', choices, other, result: other ? walk(other) : null }
  }, [code, place, loaded, attempt, chosen, reverse, picking])
}
