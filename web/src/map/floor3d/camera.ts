// Screen positions of points above the ground, and back.
//
// The view raises the camera's centre to the floor in view. MapLibre's own
// project(), unproject() and queryRenderedFeatures() only know the ground, so
// they miss what is drawn. These use the camera matrix that custom 3D layers
// use, which is the one the floors are drawn with (#120).
import maplibregl from 'maplibre-gl'
import type { Frame, XY } from './frame'
import type { RoomPlan } from './scene'
import type { Projector } from './stack'

/** Frame the selected room beside or above the floating details card. */
export function roomFraming(map: maplibregl.Map, frame: Frame, room: RoomPlan, detailZoom: number) {
  const container = map.getContainer()
  const viewport = container.getBoundingClientRect()
  const indoor = container.closest('.indoor-view')
  const card = indoor?.querySelector('.place-sheet')?.getBoundingClientRect()
  const header = indoor?.querySelector('.b3d-bar')?.getBoundingClientRect()
  const controls = indoor?.querySelector('.b3d-side')?.getBoundingClientRect()
  const controlsAbove = controls !== undefined && controls.width > controls.height
  const gap = 12
  const padding = {
    left: gap,
    right: controls && !controlsAbove ? viewport.right - controls.left + gap : gap,
    top: Math.max(header?.bottom ?? viewport.top, controlsAbove ? controls.bottom : viewport.top) - viewport.top + gap,
    bottom: gap,
  }
  if (card) {
    const width = viewport.width - padding.left - padding.right
    const height = viewport.height - padding.top - padding.bottom
    const besideWidth = viewport.right - padding.right - card.right - gap
    const aboveHeight = card.top - viewport.top - padding.top - gap
    if (besideWidth * height >= width * aboveHeight) padding.left = card.right - viewport.left + gap
    else padding.bottom = viewport.bottom - card.top + gap
  }

  const bounds = new maplibregl.LngLatBounds()
  for (const point of room.polygons.flat(2)) bounds.extend(frame.toMap(point))
  // MapLibre adds its current camera padding to the padding used to fit bounds.
  const current = map.getPadding()
  const fit = map.cameraForBounds(bounds, {
    bearing: map.getBearing(),
    padding: {
      top: Math.max(0, padding.top - (current.top ?? 0)),
      right: Math.max(0, padding.right - (current.right ?? 0)),
      bottom: Math.max(0, padding.bottom - (current.bottom ?? 0)),
      left: Math.max(0, padding.left - (current.left ?? 0)),
    },
  })
  return {
    center: bounds.getCenter(),
    zoom: Math.min(Math.max(map.getZoom(), detailZoom), fit?.zoom ?? detailZoom),
    padding,
  }
}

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

/**
 * Move the camera's centre to `target` (a plan point), kept within `margin`
 * metres of the building. Every move that shifts the centre goes through here,
 * so they all share one limit. A centre already outside the limit is never
 * pulled back in one jump: the limit only stops it going further out.
 */
export function moveCentre(map: maplibregl.Map, frame: Frame, target: XY, margin: number) {
  const now = planPointAt(map, frame, map.transform.centerPoint, map.getCenterElevation()) ?? target
  const { minX, minY, maxX, maxY } = frame.bounds
  const clamp = (v: number, lo: number, hi: number, at: number) => Math.max(Math.min(lo, at), Math.min(Math.max(hi, at), v))
  map.jumpTo({ center: frame.toMap([
    clamp(target[0], minX - margin, maxX + margin, now[0]),
    clamp(target[1], minY - margin, maxY + margin, now[1]),
  ]) })
}

/** Pan in the camera's raised plane so a drag follows the floor at any pitch, staying within `margin` metres of the building. */
export function panBuilding(map: maplibregl.Map, frame: Frame, dx: number, dy: number, margin: number) {
  const { x, y } = map.transform.centerPoint
  const target = planPointAt(map, frame, { x: x - dx, y: y - dy }, map.getCenterElevation())
  if (target) moveCentre(map, frame, target, margin)
}
