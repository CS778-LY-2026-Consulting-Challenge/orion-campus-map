// A local frame for one building: plan positions in metres from the centre of
// the building's bounding box (x east, y north), and where to draw them.
//
// The 3D view floats the building high above an invisible ground, and MapLibre
// loads map tiles for the ground it sees, which is then some way from the
// building. So the building is drawn at the centre of the zoom-16 tile that
// holds it, where one tile always holds the whole building (#120). The move is
// a few hundred metres at most; nothing else is drawn on this map.
import type { LngLat, Shape } from '../../shared/types'

/** A point in the building's plan, in metres. */
export type XY = [x: number, y: number]

export type Frame = {
  /** Plan position of a real-world point. */
  toLocal: (p: LngLat) => XY
  /** The real-world point at a plan position, the inverse of toLocal. Saved and shared positions use this, never toMap. */
  toLngLat: (p: XY) => LngLat
  /** Where a plan position is drawn on the map. */
  toMap: (p: XY) => LngLat
  /** The plan position drawn at a map position. */
  fromMap: (p: LngLat) => XY
  /** The building's bounding box in the plan. */
  bounds: { minX: number; minY: number; maxX: number; maxY: number }
}

const METRES_PER_DEGREE = 111_320
export const TILE_ZOOM = 16

export function makeFrame(shape: Shape): Frame {
  const points = shape.flat(2)
  const lngs = points.map((p) => p[0])
  const lats = points.map((p) => p[1])
  const centre: LngLat = [(Math.min(...lngs) + Math.max(...lngs)) / 2, (Math.min(...lats) + Math.max(...lats)) / 2]
  const perLng = METRES_PER_DEGREE * Math.cos((centre[1] * Math.PI) / 180)
  const drawAt = tileCentre(centre, TILE_ZOOM)

  const toLocal = ([lng, lat]: LngLat): XY => [(lng - centre[0]) * perLng, (lat - centre[1]) * METRES_PER_DEGREE]
  const toLngLat = ([x, y]: XY): LngLat => [centre[0] + x / perLng, centre[1] + y / METRES_PER_DEGREE]
  const toMap = ([x, y]: XY): LngLat => [drawAt[0] + x / perLng, drawAt[1] + y / METRES_PER_DEGREE]
  const fromMap = ([lng, lat]: LngLat): XY => [(lng - drawAt[0]) * perLng, (lat - drawAt[1]) * METRES_PER_DEGREE]
  const local = points.map(toLocal)
  const xs = local.map((p) => p[0])
  const ys = local.map((p) => p[1])
  return {
    toLocal,
    toLngLat,
    toMap,
    fromMap,
    bounds: { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) },
  }
}

/** Centre of the web-mercator tile at `zoom` that holds `p`. */
export function tileCentre([lng, lat]: LngLat, zoom: number): LngLat {
  const n = 2 ** zoom
  const latRad = (lat * Math.PI) / 180
  const tx = Math.floor(((lng + 180) / 360) * n)
  const ty = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n)
  const centreLat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (ty + 0.5)) / n))) * 180) / Math.PI
  return [((tx + 0.5) / n) * 360 - 180, centreLat]
}
