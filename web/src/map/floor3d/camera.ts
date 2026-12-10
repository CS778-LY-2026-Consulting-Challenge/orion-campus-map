// Screen positions of points above the ground, and back.
//
// The view raises the camera's centre to the floor in view. MapLibre's own
// project(), unproject() and queryRenderedFeatures() only know the ground, so
// they miss what is drawn. These use the camera matrix that custom 3D layers
// use, which is the one the floors are drawn with (#120).
import maplibregl from 'maplibre-gl'
import type { Frame, XY } from './frame'
import type { Projector } from './stack'

type ScreenBox = Pick<DOMRect, 'top' | 'bottom' | 'left' | 'right' | 'width' | 'height'>

/** Leave the largest usable map region beside or above the actual visible controls. */
export function selectionPadding(viewport: ScreenBox, header?: ScreenBox, controls?: ScreenBox, card?: ScreenBox | ScreenBox[], gap = 16) {
  const visible = (box?: ScreenBox) => box !== undefined && box.width > 0 && box.height > 0
  const controlsAbove = visible(controls) && controls!.width > controls!.height
  const padding = {
    left: gap,
    right: visible(controls) && !controlsAbove ? viewport.right - controls!.left + gap : gap,
    top: Math.max(visible(header) ? header!.bottom : viewport.top, controlsAbove ? controls!.bottom : viewport.top) - viewport.top + gap,
    bottom: gap,
  }
  let regions = [{ left: viewport.left + padding.left, right: viewport.right - padding.right,
    top: viewport.top + padding.top, bottom: viewport.bottom - padding.bottom }]
  for (const overlay of (Array.isArray(card) ? card : card ? [card] : []).filter(visible)) {
    const blocked = { left: overlay.left - gap, right: overlay.right + gap, top: overlay.top - gap, bottom: overlay.bottom + gap }
    regions = regions.flatMap(region => {
      if (blocked.right <= region.left || blocked.left >= region.right || blocked.bottom <= region.top || blocked.top >= region.bottom) return [region]
      return [
        { ...region, right: Math.min(region.right, blocked.left) },
        { ...region, left: Math.max(region.left, blocked.right) },
        { ...region, bottom: Math.min(region.bottom, blocked.top) },
        { ...region, top: Math.max(region.top, blocked.bottom) },
      ].filter(area => area.right > area.left && area.bottom > area.top)
    })
  }
  const area = (region: (typeof regions)[number]) => (region.right - region.left) * (region.bottom - region.top)
  const available = regions.sort((a, b) => area(b) - area(a))[0]
  return available ? { left: available.left - viewport.left, right: viewport.right - available.right,
    top: available.top - viewport.top, bottom: viewport.bottom - available.bottom } : padding
}

/** Both the dock and its separate results panel obscure the map. */
export function visibleMapPadding(container: HTMLElement, gap = 16) {
  const shell = container.closest('.indoor-view')
  const overlays = [...(shell?.querySelectorAll('.place-sheet, .explore-results-panel, .place-sheet > .b3d-map-actions') ?? [])]
    .map(element => element.getBoundingClientRect())
  return selectionPadding(container.getBoundingClientRect(), shell?.querySelector('.b3d-bar')?.getBoundingClientRect(),
    shell?.querySelector('.b3d-side')?.getBoundingClientRect(), overlays, gap)
}

export type SelectionTarget = { point: XY; polygons?: XY[][][] }

/** Frame room geometry, or the context around a device's precise saved position. */
export function placeFraming(map: maplibregl.Map, frame: Frame, target: SelectionTarget, detailZoom: number) {
  const container = map.getContainer()
  const padding = visibleMapPadding(container)
  const bounds = new maplibregl.LngLatBounds()
  const [x, y] = target.point
  const points: XY[] = target.polygons?.flat(2) ?? [[x - 6, y - 6], [x + 6, y + 6]]
  for (const point of points) bounds.extend(frame.toMap(point))
  const current = map.getPadding()
  const fit = map.cameraForBounds(bounds, {
    bearing: map.getBearing(),
    padding: {
      top: Math.max(0, padding.top - (current.top ?? 0)), right: Math.max(0, padding.right - (current.right ?? 0)),
      bottom: Math.max(0, padding.bottom - (current.bottom ?? 0)), left: Math.max(0, padding.left - (current.left ?? 0)),
    },
  })
  return {
    center: target.polygons ? bounds.getCenter() : frame.toMap(target.point),
    zoom: Math.min(Math.max(map.getZoom(), detailZoom), fit?.zoom ?? detailZoom, map.getMaxZoom()),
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
