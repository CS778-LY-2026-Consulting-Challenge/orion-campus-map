import type { FeatureCollection, Polygon } from 'geojson'
import type { Facility } from '../../shared/types'
import type { Frame, XY } from './frame'
import { inPolygon, roomAt, type Scene } from './scene'

/** Resolve saved room links first, then the facility's actual position. */
export function facilityHighlights(scene: Scene, frame: Frame, floorIds: string[], facilities: Facility[], highlightedIds: string[]) {
  const highlighted = new Set(highlightedIds)
  const roomIds = new Set<string>()
  const patches: FeatureCollection<Polygon, { f: number }> = { type: 'FeatureCollection', features: [] }
  for (const facility of facilities) {
    if (!highlighted.has(facility.id)) continue
    const f = floorIds.indexOf(facility.floorId)
    if (f < 0) continue
    const point = frame.toLocal(facility.point)
    const room = scene.rooms.find((room) => room.id === facility.roomId && room.f === f) ?? roomAt(scene.rooms, f, point)
    if (room) {
      roomIds.add(room.id)
      if (room.hasGeometry) continue
    }
    // Open floor and point-only rooms have no known area. Highlight the local position.
    for (const radius of [3, 1.5, 0.45, 0.15]) {
      const ring: XY[] = [[-radius, -radius], [radius, -radius], [radius, radius], [-radius, radius], [-radius, -radius]].map(([x, y]) => [point[0] + x, point[1] + y])
      if (!scene.outlines[f].some((polygon) => ring.every((p) => inPolygon(p, polygon)))) continue
      patches.features.push({ type: 'Feature', properties: { f }, geometry: { type: 'Polygon', coordinates: [ring.map(frame.toMap)] } })
      break
    }
  }
  return { roomIds, patches }
}
