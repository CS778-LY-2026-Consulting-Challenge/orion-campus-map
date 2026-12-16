import { layoutMarkers, type MarkerBox } from './markerLayout'

export type DensityMarker = MarkerBox & {
  required: boolean; matchesFilter: boolean; group: string
  /** A room's name with no icon: it takes only the space the icons leave (#303). */
  nameOnly: boolean
}

/** How much detail the floor shows, from 0 as it opens to 2 zoomed well in; zoom is relative to fitting the floor. */
export function markerDetail(relativeZoom: number): 0 | 1 | 2 {
  return relativeZoom >= 1.4 ? 2 : relativeZoom >= 0.65 ? 1 : 0
}

/** Budgets scale with viewport area and detail. */
export function markerDensity(width: number, height: number, relativeZoom: number) {
  const detail = markerDetail(relativeZoom)
  const area = Math.min(1.5, width * height / 700_000)
  return { budget: Math.max(2, Math.round([7, 14, 26][detail] * area)), gap: [28, 20, 12][detail] }
}

/** Only requested results move to avoid overlap; background labels stay at their real locations. */
export function visibleMarkers(markers: DensityMarker[], width: number, height: number, relativeZoom: number, filtering: boolean): MarkerBox[] {
  const { budget, gap } = markerDensity(width, height, relativeZoom)
  const onscreen = (m: MarkerBox) => m.x + m.halfWidth >= 0 && m.y + m.halfHeight >= 0 && m.x - m.halfWidth <= width && m.y - m.halfHeight <= height
  const candidates = markers.filter(onscreen).filter((marker) => !filtering || marker.matchesFilter)
  const placed = layoutMarkers(candidates.filter((m) => m.required)).filter(onscreen)
  if (filtering) return placed
  // Round-robin categories so a floor with many stairs cannot consume the budget.
  const groups = new Map<string, DensityMarker[]>()
  for (const marker of candidates.filter((m) => !m.required && !m.nameOnly)) {
    const group = groups.get(marker.group) ?? []
    group.push(marker)
    groups.set(marker.group, group)
  }
  const ordered: DensityMarker[] = []
  const longest = Math.max(0, ...[...groups.values()].map((group) => group.length))
  for (let i = 0; i < longest; i++) {
    for (const group of groups.values()) if (group[i]) ordered.push(group[i])
  }
  // Rooms known only by a name come after every icon.
  ordered.push(...candidates.filter((m) => !m.required && m.nameOnly))
  let background = 0
  for (const marker of ordered) {
    if (marker.required || background >= budget) continue
    if (placed.some((other) => Math.abs(marker.x - other.x) < marker.halfWidth + other.halfWidth + gap
      && Math.abs(marker.y - other.y) < marker.halfHeight + other.halfHeight + gap)) continue
    placed.push(marker)
    background++
  }
  return placed
}
