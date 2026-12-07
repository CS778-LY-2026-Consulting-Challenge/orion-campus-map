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
