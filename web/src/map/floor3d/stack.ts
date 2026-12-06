// How the floors are stacked, and which floor is under the pointer.
//
// Three states (variant D of prototype #120):
// - Whole building: no floor in focus; the floors sit together under a roof.
// - Preview: the building comes apart evenly (an exploded view), and the floors
//   above and below the previewed one part a little more.
// - Inside: the floor in view stays put and the others move far away as faint
//   ghosts; in the flat plan view they are hidden.
import type { XY } from './frame'
import { STOREY } from './scene'

/** Height of the bottom floor: the building floats so lower floors have room to move down. */
export const BASE = 120
const HOVER_GAP = 5
const PART = 8
const INSIDE_GAP = 18
/** Opacity of the floors around the one in view: --floor-lifted-opacity in the design tokens (#112). */
export const GHOST = 0.18

export type FloorPose = { /** height of the floor's base, metres */ o: number; /** opacity */ a: number }

/** Where a floor sits in the even exploded view, before parting. */
export function explodedHeight(i: number, count: number) {
  return BASE + i * STOREY + (i - (count - 1) / 2) * HOVER_GAP
}

export function floorPoses(count: number, focus: number | null, inside: boolean, flat: boolean): FloorPose[] {
  return Array.from({ length: count }, (_, i) => {
    if (focus === null) return { o: BASE + i * STOREY, a: 1 }
    if (!inside) return { o: explodedHeight(i, count) + Math.sign(i - focus) * PART, a: i === focus ? 1 : GHOST }
    return { o: explodedHeight(focus, count) + (i - focus) * (STOREY + INSIDE_GAP), a: i === focus ? 1 : flat ? 0 : GHOST * 0.6 }
  })
}

/** Screen position of a plan point at a height. */
export type Projector = (p: XY, alt: number) => { x: number; y: number }
type Bounds = { minX: number; minY: number; maxX: number; maxY: number }

/**
 * Which floor the pointer is over, or null for an empty area. The building is
 * cut into one band per floor along its long axis on screen, at the pointer's
 * position along it. Bands reach halfway into the gaps around each floor, so
 * the targets are big, and they use the even exploded view (without parting),
 * so moving up and down walks through the floors in order.
 */
export function floorUnder(project: Projector, pt: { x: number; y: number }, bounds: Bounds, count: number, focus: number | null): number | null {
  const heights = Array.from({ length: count }, (_, i) => (focus === null ? BASE + i * STOREY : explodedHeight(i, count)))
  const cx = (bounds.minX + bounds.maxX) / 2
  const cy = (bounds.minY + bounds.maxY) / 2
  // Measure along whichever plan axis is wider on screen.
  const ax: [XY, XY] = [[bounds.minX, cy], [bounds.maxX, cy]]
  const ay: [XY, XY] = [[cx, bounds.minY], [cx, bounds.maxY]]
  const spread = ([p, q]: [XY, XY]) => Math.abs(project(q, BASE).x - project(p, BASE).x)
  const [axis, cross] = spread(ax) >= spread(ay) ? [ax, ay] : [ay, ax]
  const a = project(axis[0], BASE)
  const b = project(axis[1], BASE)
  const t = (pt.x - a.x) / (b.x - a.x || 1)
  if (t < -0.12 || t > 1.12) return null
  const k = Math.min(1, Math.max(0, t))
  const along: XY = [axis[0][0] + (axis[1][0] - axis[0][0]) * k, axis[0][1] + (axis[1][1] - axis[0][1]) * k]
  // Shift a plan point across the building, keeping its place along the axis.
  const across = (end: XY): XY => [along[0] + end[0] - cx, along[1] + end[1] - cy]
  const ends = cross.map(across)
  const bottom = Math.max(...ends.map((e) => project(e, heights[0]).y))
  const top = Math.min(...ends.map((e) => project(e, heights[count - 1] + STOREY).y))
  if (pt.y > bottom + 8 || pt.y < top - 8) return null
  for (let i = count - 1; i >= 1; i--) {
    const split = (heights[i - 1] + STOREY + heights[i]) / 2
    if (pt.y <= project(along, split).y) return i
  }
  return 0
}

/** The floor an arrow key moves to, or null for other keys. With no floor in focus, up starts at the bottom and down at the top. */
export function floorForKey(key: string, current: number | null, count: number): number | null {
  if (key === 'ArrowUp') return current === null ? 0 : Math.min(count - 1, current + 1)
  if (key === 'ArrowDown') return current === null ? count - 1 : Math.max(0, current - 1)
  return null
}
