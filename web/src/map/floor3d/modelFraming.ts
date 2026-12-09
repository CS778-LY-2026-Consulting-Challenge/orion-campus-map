import type maplibregl from 'maplibre-gl'
import type { Frame, XY } from './frame'
import { planPointAt, projector } from './camera'

type Padding = Required<maplibregl.PaddingOptions>
export type ModelPoint = { point: XY; elevation: number }
type Camera = { center: maplibregl.LngLatLike; zoom: number; pitch: number; bearing: number; elevation: number; padding: Padding }

/** Fit the projected 3D model, leaving a small margin inside the unobscured map. */
export function modelFrameStep(points: { x: number; y: number }[], width: number, height: number, padding: Padding, fill = .94) {
  const xs = points.map(point => point.x), ys = points.map(point => point.y)
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys)
  return {
    scale: fill * Math.min((width - padding.left - padding.right) / (right - left), (height - padding.top - padding.bottom) / (bottom - top)),
    centre: { x: (left + right) / 2, y: (top + bottom) / 2 },
  }
}

/** Measure candidate cameras synchronously; restore the live view before the animated move. */
export function fitModel(map: maplibregl.Map, frame: Frame, points: ModelPoint[], camera: Camera, fill = .94): Camera {
  const before = { center: map.getCenter().toArray(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), elevation: map.getCenterElevation(), padding: map.getPadding() }
  const minimum = map.getMinZoom()
  let center = camera.center, zoom = camera.zoom
  try {
    map.setMinZoom(0)
    for (let step = 0; step < 8; step++) {
      map.jumpTo({ ...camera, center, zoom })
      const project = projector(map, frame)
      const fitted = modelFrameStep(points.map(point => project(point.point, point.elevation)), map.getContainer().clientWidth, map.getContainer().clientHeight, camera.padding, fill)
      const localCenter = planPointAt(map, frame, fitted.centre, camera.elevation)
      if (localCenter) center = frame.toMap(localCenter)
      const delta = Math.max(-1, Math.min(1, Math.log2(fitted.scale)))
      zoom = Math.max(0, Math.min(map.getMaxZoom(), zoom + delta))
    }
    return { ...camera, center, zoom }
  } finally {
    map.jumpTo(before)
    map.setMinZoom(minimum)
  }
}
