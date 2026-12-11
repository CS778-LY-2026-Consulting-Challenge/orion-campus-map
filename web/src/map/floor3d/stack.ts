// How the floors are stacked, and which floor is under the pointer.
//
// Three states (variant D of prototype #120):
// - Whole building: no floor in focus; the floors sit together under a roof.
// - Preview: the building comes apart evenly (an exploded view), and the floors
//   above and below the previewed one part a little more.
// - Inside: the floor in view stays put and the others move far away as faint
//   ghosts; in the flat plan view they are hidden.
import type { XY } from './frame'
import { STOREY, inPolygon } from './scene'

/** Height of the bottom floor: the building floats so lower floors have room to move down. */
export const BASE = 120
const HOVER_GAP = 5
/** The most that all those gaps add up to, so a tall building's top floors stay in view. */
const HOVER_SPREAD = 40
const PART = 12
const INSIDE_GAP = 30
/** Opacity of the floors around the one in view: --floor-lifted-opacity in the design tokens (#112). */
export const GHOST = 0.18

export type FloorPose = { /** height of the floor's base, metres */ o: number; /** opacity */ a: number }

/** Where a floor sits in the even exploded view, before parting. */
export function explodedHeight(i: number, count: number) {
  const gap = Math.min(HOVER_GAP, HOVER_SPREAD / Math.max(1, count - 1))
  return BASE + i * STOREY + (i - (count - 1) / 2) * gap
}

export function floorPoses(count: number, focus: number | null, inside: boolean, flat: boolean): FloorPose[] {
  return Array.from({ length: count }, (_, i) => {
    if (focus === null) return { o: BASE + i * STOREY, a: 1 }
    if (!inside) return { o: explodedHeight(i, count) + Math.sign(i - focus) * PART, a: i === focus ? 1 : GHOST }
    return { o: explodedHeight(focus, count) + (i - focus) * (STOREY + INSIDE_GAP), a: i === focus ? 1 : flat ? 0 : GHOST * 0.4 }
  })
}

/** Screen position of a plan point at a height. */
export type Projector = (p: XY, alt: number) => { x: number; y: number }

/** The plan point the pointer sees at a height, or null if that level is not in view under it. */
export type Sight = (alt: number) => XY | null

/** How far past a floor's edge, in metres, the pointer still counts as on it. */
const REACH = 0.6
/** How finely the line of sight is followed down through the stack, in metres of height. */
const STEP = 0.35

/**
 * Which floor the pointer is over, or null when it is over anything else, such
 * as the island. The pointer's line of sight is followed down from the top of
 * the stack, and the first floor outline it passes through is the one in view,
 * so only the building's real shape counts, not its bounding box. Each floor
 * owns the space halfway into the gaps around it, so moving up and down walks
 * through the floors with no dead gaps. Heights are the even exploded view
 * (without parting), so a previewed floor does not move out from under the pointer.
 * With the floors together, those below `ground` are underground, out of sight.
 */
export function floorUnder(see: Sight, outlines: XY[][][][], count: number, focus: number | null, ground = 0): number | null {
  const lowest = focus === null ? ground : 0
  const heights = Array.from({ length: count }, (_, i) => (focus === null ? BASE + i * STOREY : explodedHeight(i, count)))
  const low = (i: number) => (i === lowest ? heights[lowest] : (heights[i - 1] + STOREY + heights[i]) / 2)
  const high = (i: number) => (i === count - 1 ? heights[i] + STOREY : (heights[i] + STOREY + heights[i + 1]) / 2)
  let floor = count - 1
  for (let z = high(count - 1); z >= low(lowest); z -= STEP) {
    while (floor > lowest && z < low(floor)) floor--
    const p = see(z)
    if (p && onOutline(p, outlines[floor])) return floor
  }
  return null
}

function onOutline(p: XY, polys: XY[][][]) {
  if (polys.some((poly) => inPolygon(p, poly))) return true
  return polys.some((poly) => poly.some((ring) => ring.some((a, i) => {
    const b = ring[(i + 1) % ring.length]
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t) < REACH
  })))
}

/** The floor an arrow key moves to, or null for other keys. With no floor in focus, up starts at the bottom and down at the top. */
export function floorForKey(key: string, current: number | null, count: number): number | null {
  if (key === 'ArrowUp') return current === null ? 0 : Math.min(count - 1, current + 1)
  if (key === 'ArrowDown') return current === null ? count - 1 : Math.max(0, current - 1)
  return null
}
