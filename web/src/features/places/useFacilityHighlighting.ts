import { useMemo, useState } from 'react'
import type { BuildingData, Facility } from '../../shared/types'

/** Exploration results own their highlights; opening a place clears the result set. */
export function useFacilityHighlighting(building: BuildingData | null, facilities: Facility[], active: boolean) {
  const [categoryHighlights, setCategoryHighlights] = useState<string[]>([])
  const highlightedFacilityIds = useMemo(() => {
    const ids = new Set(categoryHighlights)
    return facilities.filter(item => ids.has(item.id)).map(item => item.id)
  }, [categoryHighlights, facilities])
  const highlightedRoomIds = useMemo(() => {
    if (!building) return []
    const ids = new Set(categoryHighlights)
    return [...new Set([
      ...facilities.filter(item => ids.has(item.id)).flatMap(item => item.roomId ? [item.roomId] : []),
      ...building.rooms.filter(room => ids.has(room.id)).map(room => room.id),
    ])]
  }, [building, facilities, categoryHighlights])
  const matchCounts = useMemo(() => {
    if (!active) return undefined
    const ids = new Set(categoryHighlights)
    const destinations = new Map<string, string>()
    for (const item of facilities) if (ids.has(item.id)) destinations.set(item.roomId ?? item.id, item.floorId)
    for (const room of building?.rooms ?? []) if (ids.has(room.id)) destinations.set(room.id, room.floorId)
    const counts: Record<string, number> = {}
    for (const floorId of destinations.values()) counts[floorId] = (counts[floorId] ?? 0) + 1
    return counts
  }, [active, building, facilities, categoryHighlights])
  return { categoryHighlights, setCategoryHighlights, highlightedFacilityIds, highlightedRoomIds, matchCounts }
}
