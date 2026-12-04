// Screen positions of points above the ground, and back.
//
// The view raises the camera's centre to the floor in view. MapLibre's own
// project(), unproject() and queryRenderedFeatures() only know the ground, so
// they miss what is drawn. These use the camera matrix that custom 3D layers
// use, which is the one the floors are drawn with (#120).
import maplibregl from 'maplibre-gl'
import type { Frame, XY } from './frame'
import type { Projector } from './stack'

export function projector(map: maplibregl.Map, frame: Frame): Projector {
  const m = map.transform.getProjectionDataForCustomLayer(false).mainMatrix
  const { clientWidth: w, clientHeight: h } = map.getContainer()
  return (p, alt) => {
    const c = maplibregl.MercatorCoordinate.fromLngLat(frame.toMap(p), alt)
    const cx = m[0] * c.x + m[4] * c.y + m[8] * c.z + m[12]
    const cy = m[1] * c.x + m[5] * c.y + m[9] * c.z + m[13]
    const cw = m[3] * c.x + m[7] * c.y + m[11] * c.z + m[15]
    return { x: ((cx / cw + 1) / 2) * w, y: ((1 - cy / cw) / 2) * h }
  }
}

/** The plan point under a screen point, on the level plane `alt` metres up; null if that plane is not under it. */
export function planPointAt(map: maplibregl.Map, frame: Frame, pt: { x: number; y: number }, alt: number): XY | null {
  const m = map.transform.getProjectionDataForCustomLayer(false).mainMatrix
  const { clientWidth: w, clientHeight: h } = map.getContainer()
  const nx = (pt.x / w) * 2 - 1
  const ny = 1 - (pt.y / h) * 2
  const z = maplibregl.MercatorCoordinate.fromLngLat(frame.toMap([0, 0]), alt).z
  // Solve clip.x / clip.w = nx and clip.y / clip.w = ny for the mercator x and y.
  const a11 = m[0] - nx * m[3]
  const a12 = m[4] - nx * m[7]
  const b1 = nx * (m[11] * z + m[15]) - (m[8] * z + m[12])
  const a21 = m[1] - ny * m[3]
  const a22 = m[5] - ny * m[7]
  const b2 = ny * (m[11] * z + m[15]) - (m[9] * z + m[13])
  const det = a11 * a22 - a12 * a21
  if (Math.abs(det) < 1e-12) return null
  const x = (b1 * a22 - a12 * b2) / det
  const y = (a11 * b2 - b1 * a21) / det
  // Behind the camera: the plane is not what the pointer sees.
  if (m[3] * x + m[7] * y + m[11] * z + m[15] <= 0) return null
  return frame.fromMap(new maplibregl.MercatorCoordinate(x, y, 0).toLngLat().toArray())
}

/** Pan in the camera's raised plane so a drag follows the floor at any pitch. */
export function panBuilding(map: maplibregl.Map, frame: Frame, dx: number, dy: number) {
  const { x, y } = map.transform.centerPoint
  const target = planPointAt(map, frame, { x: x - dx, y: y - dy }, map.getCenterElevation())
  if (!target) return
  const { minX, minY, maxX, maxY } = frame.bounds
  map.jumpTo({ center: frame.toMap([
    Math.max(minX, Math.min(maxX, target[0])),
    Math.max(minY, Math.min(maxY, target[1])),
  ]) })
}
