import type { Map, Point } from 'maplibre-gl'
import { BUILDING_CODES_FROM } from './view'

/** A visible tag wins over nearby polygons; the slop still helps small buildings. */
export function buildingAtPoint(map: Pick<Map, 'queryRenderedFeatures' | 'getZoom'>, point: Point): string | null {
  // MapLibre includes fully transparent symbols in rendered-feature queries.
  if (map.getZoom() > BUILDING_CODES_FROM) {
    const label = map.queryRenderedFeatures(point, { layers: ['building-label'] })[0]
    if (label) return String(label.properties.code)
  }
  const { x, y } = point
  const building = map.queryRenderedFeatures([[x - 8, y - 8], [x + 8, y + 8]], { layers: ['building-fill'] })[0]
  return building ? String(building.properties.code) : null
}
