// How far the 3D view zooms out, and when facility markers shrink (#156).

/** Zooming out this far past the view a floor opens with still shows the floor at a readable size. */
const ZOOM_OUT_MARGIN = 0.5
/** Below the view a floor opens with by this much, facility markers shrink to state dots. */
const COMPACT_BELOW = 0.2

type Views = {
  inside: boolean
  flat: boolean
  /** The whole building, as it opens. */
  buildingZoom: number
  /** One floor in 3D, as it opens: the whole floor fits on screen. */
  floorZoom: number
  /** One floor as a flat plan, as it opens. */
  planZoom: number
}

/** The furthest the view may zoom out: inside a floor, only a little past the whole floor. */
export function minZoom({ inside, flat, buildingZoom, floorZoom, planZoom }: Views): number {
  if (!inside) return buildingZoom - 1.5
  return (flat ? planZoom : floorZoom) - ZOOM_OUT_MARGIN
}

/** Whether facility markers shrink to state dots: zoomed out below the floor's opening view. */
export function compactMarkers(zoom: number, { flat, floorZoom, planZoom }: Pick<Views, 'flat' | 'floorZoom' | 'planZoom'>): boolean {
  return zoom < (flat ? planZoom : floorZoom) - COMPACT_BELOW
}

/**
 * How far one wheel event zooms, in zoom levels: a mouse wheel's notch about
 * a quarter of a level, a trackpad's pinch (sent with Ctrl) faster for the
 * same distance, as MapLibre's own wheel zoom does. Never more than one level
 * at once, so a fast trackpad flick cannot leap the camera across the island.
 */
export function wheelZoomDelta({ deltaY, deltaMode, ctrlKey }: { deltaY: number; deltaMode: number; ctrlKey: boolean }): number {
  // Lines and pages are turned into pixels first.
  const pixels = deltaMode === 1 ? deltaY * 40 : deltaMode === 2 ? deltaY * 800 : deltaY
  const zoom = -pixels * (ctrlKey ? 1 / 100 : 1 / 450)
  return Math.max(-1, Math.min(1, zoom))
}
