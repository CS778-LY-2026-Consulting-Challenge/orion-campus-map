// The shape of a building with wings and a tower, read from its floors' outlines.
import type { XY } from '../frame'
import { ringArea } from '../scene'

/** What a floor of the ClockTower is: a storey of the main building, its attic, the tower's base or the tower's shaft. */
export type Level = 'main' | 'attic' | 'base' | 'shaft'

/** What each floor is, from how big it is: the last big floor is the attic, and the tower stands on it. */
export function levelsOf(outlines: XY[][][][]): Level[] {
  const areas = outlines.map((outline) => outline.reduce((sum, [ring]) => sum + ringArea(ring), 0))
  const attic = areas.findLastIndex((area) => area >= Math.max(...areas) * 0.75)
  return areas.map((_, f) => (f < attic ? 'main' : f === attic ? 'attic' : f < areas.length - 1 ? 'base' : 'shaft'))
}

/** How far the way turns at `b` on the way from `a` to `c`: positive to the left. */
const bend = (a: XY, b: XY, c: XY) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])

/** A closed ring's corners, without the points along its straight walls. */
export function cornersOf(ring: XY[]): XY[] {
  const pts = ring.slice(0, -1)
  return pts.filter((p, i) => Math.abs(bend(pts[(i + pts.length - 1) % pts.length], p, pts[(i + 1) % pts.length])) > 0.6)
}

/** The area inside a ring's corners: positive when they go anticlockwise. */
const signedArea = (pts: XY[]) => pts.reduce((sum, [x, y], i) => sum + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * y, 0) / 2

/** Whether the building sticks out at each of its corners, rather than turning in. */
export function sticksOut(pts: XY[]): boolean[] {
  const way = Math.sign(signedArea(pts))
  return pts.map((p, i) => Math.sign(bend(pts[(i + pts.length - 1) % pts.length], p, pts[(i + 1) % pts.length])) === way)
}

/** The end wall of a wing: its middle, length and direction, and the side it faces. */
export type GableEnd = { middle: XY; length: number; rot: number; out: XY }

/** The walls at the ends of a building's wings: between two corners that stick out, about as wide as a wing. */
export function gableEnds(ring: XY[]): GableEnd[] {
  const pts = cornersOf(ring)
  const out = sticksOut(pts)
  const way = Math.sign(signedArea(pts))
  return pts.flatMap((a, i): GableEnd[] => {
    const k = (i + 1) % pts.length
    const b = pts[k]
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (!out[i] || !out[k] || length < 7.5 || length > 14) return []
    const dx = (b[0] - a[0]) / length
    const dy = (b[1] - a[1]) / length
    return [{ middle: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], length, rot: Math.atan2(dy, dx), out: [dy * way, -dx * way] }]
  })
}
