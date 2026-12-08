import { useMemo, useState } from 'react'
import type { BuildingData, Facility } from '../../shared/types'
import { countByFloor, matchedFacilityIds, matchedRoomIds, type PlaceResult } from '../filter/filter'

/** One selection drives category rows, floor counts, labels and floor surfaces. */
export function useFacilityHighlighting(building: BuildingData | null, facilities: Facility[], results: PlaceResult[], filterActive: boolean) {
  const [categoryHighlights, setCategoryHighlights] = useState<string[]>([])
  const highlightedFacilityIds = useMemo(() => categoryHighlights.length ? categoryHighlights : matchedFacilityIds(results), [categoryHighlights, results])
  const highlightedRoomIds = useMemo(() => {
    if (!categoryHighlights.length) return matchedRoomIds(results)
    if (!building) return []
    const ids = new Set(categoryHighlights)
    return [...new Set([
      ...facilities.filter((facility) => ids.has(facility.id)).flatMap((facility) => facility.roomId ? [facility.roomId] : []),
      ...building.rooms.filter((room) => ids.has(room.id)).map((room) => room.id),
    ])]
  }, [building, facilities, categoryHighlights, results])
  const matchCounts = useMemo(() => {
    if (!categoryHighlights.length) return filterActive ? countByFloor(results) : undefined
    const ids = new Set(categoryHighlights)
    const counts: Record<string, number> = {}
    for (const item of [...facilities, ...(building?.rooms ?? [])]) {
      if (ids.has(item.id)) counts[item.floorId] = (counts[item.floorId] ?? 0) + 1
    }
    return counts
  }, [building, facilities, categoryHighlights, results, filterActive])
  return { categoryHighlights, setCategoryHighlights, highlightedFacilityIds, highlightedRoomIds, matchCounts }
}
