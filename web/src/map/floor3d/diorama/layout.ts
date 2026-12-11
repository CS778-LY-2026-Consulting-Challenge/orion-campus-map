// The building's own direction. The island, its paths, the entrance and the
// roof's fittings line up with the walls rather than with north, so a building
// set at an angle to the street sits square on its base.
import type { XY } from '../frame'
import { ringArea, type Scene } from '../scene'

/** Turn a point by `a` radians about the frame's origin. */
export const turn = ([x, y]: XY, a: number): XY => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]

/** Turn every ring of every polygon. */
export const turnAll = (polys: XY[][][], a: number): XY[][][] => polys.map((poly) => poly.map((ring) => ring.map((p) => turn(p, a))))

/** The direction most outer walls run along, in radians from east, from -45° to 45°. */
export function mainAngle(footprint: XY[][][]): number {
  let c = 0
  let s = 0
  for (const [ring] of footprint) {
    for (let i = 0; i + 1 < ring.length; i++) {
      const dx = ring[i + 1][0] - ring[i][0]
      const dy = ring[i + 1][1] - ring[i][1]
      const len = Math.hypot(dx, dy)
      // Four times the angle makes walls at right angles to each other agree.
      const a = 4 * Math.atan2(dy, dx)
      c += len * Math.cos(a)
      s += len * Math.sin(a)
    }
  }
  return Math.atan2(s, c) / 4
}

/** A box in the building's direction: its centre and half sizes in the turned frame, and the turn. */
export type TurnedBox = { cx: number; cy: number; hx: number; hy: number; angle: number }

/** The island in the building's direction. */
export type IslandBox = TurnedBox

/**
 * The whole-building view, turned from the building's own direction: every
 * building is seen from the same corner. The island uses it too, to keep its
 * tallest trees at the back, where they frame the building instead of hiding it.
 */
// Pitch is measured from looking straight down: 66 looks down about 24 degrees, low enough that
// the walls and trees fill the view rather than a wide roof, as a model is seen across a table.
export const OVERVIEW = { pitch: 66, bearing: -32 }

/** Which way the whole-building view looks from, across the island's plan (a unit vector, x east, y north). */
export const VIEWED_FROM: XY = [-Math.sin((OVERVIEW.bearing * Math.PI) / 180), -Math.cos((OVERVIEW.bearing * Math.PI) / 180)]

/** How far the island reaches past the building on each side, in metres. */
export const ISLAND_MARGIN = 18
/** How much further it reaches in front. None: the island is the same on every side, so no side reads as the front. */
export const ISLAND_FRONT = 0

/** The building's own box, square to its walls. */
export function buildingBox(footprint: XY[][][]): TurnedBox {
  const angle = mainAngle(footprint)
  const points = turnAll(footprint, -angle).flatMap(([ring]) => ring)
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  return { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, hx: (maxX - minX) / 2, hy: (maxY - minY) / 2, angle }
}

/**
 * The outline a building stands on: its lowest floor's above the ground, or the
 * next one up while that is much smaller, so the island fits the building above it.
 */
export function groundOutline({ outlines, ground }: Pick<Scene, 'outlines' | 'ground'>): XY[][][] {
  const above = outlines.slice(ground)
  const areas = above.map((outline) => outline.reduce((sum, [ring]) => sum + ringArea(ring), 0))
  const largest = Math.max(...areas)
  return above[areas.findIndex((area) => area >= largest * 0.75)]
}

/** The island around a building: `margin` metres clear on every side and `front` more on the path's side. */
export function islandBox(building: TurnedBox, margin = ISLAND_MARGIN, front = ISLAND_FRONT): IslandBox {
  return { ...building, cy: building.cy - front / 2, hx: building.hx + margin, hy: building.hy + margin + front / 2 }
}

/** A box's centre in the building's plan. */
export const centreOf = (box: TurnedBox): XY => turn([box.cx, box.cy], box.angle)
