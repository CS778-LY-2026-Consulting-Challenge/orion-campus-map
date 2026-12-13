// A pitched roof over any outline: it rises from the eaves at one slope, so
// ridges, hips and valleys fall where the slopes from the walls meet.
import * as THREE from 'three'
import type { XY } from '../frame'
import { inPolygon } from '../scene'
import { turn, turnAll } from './layout'

export type Pitch = {
  /** How far the roof reaches past the walls, in metres. */
  eave: number
  /** How steeply it rises: metres up for each metre in from the eave. */
  pitch: number
  /** How far in from the eave it keeps rising; a wider roof is flat on top. */
  run: number
}

/** Metres from a point to an outline's nearest edge: positive inside the outline, negative outside. */
export function toEdge(p: XY, outline: XY[][][]): number {
  // Squared distances, with one square root at the end: a roof asks this thousands of times.
  let best = Infinity
  for (const poly of outline) for (const ring of poly) for (let k = 1; k < ring.length; k++) {
    const [ax, ay] = ring[k - 1]
    const dx = ring[k][0] - ax
    const dy = ring[k][1] - ay
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy || 1)))
    const ex = ax + dx * t - p[0]
    const ey = ay + dy * t - p[1]
    best = Math.min(best, ex * ex + ey * ey)
  }
  const d = Math.sqrt(best)
  return outline.some((poly) => inPolygon(p, poly)) ? d : -d
}

/** How high the roof is above its eaves at a point. */
export const roofHeight = (p: XY, outline: XY[][][], { eave, pitch, run }: Pitch) => pitch * Math.max(0, Math.min(run, toEdge(p, outline) + eave))

/** A corner of the roof's mesh. `in` is metres in from the eave, and `keep` is below zero where there is no roof. */
type Corner = { x: number; y: number; z: number; in: number; keep: number }

/**
 * The roof over `outline`, its eaves at height 0, leaving out what the floor
 * above (`above`) stands on. Its texture runs up the slope, a metre to a
 * repeat. `angle` is the building's direction, which the mesh follows so its
 * ridges stay straight. Null when there is nothing to cover.
 */
export function hipRoof(outline: XY[][][], shape: Pitch, angle: number, above?: XY[][][]): THREE.BufferGeometry | null {
  const { eave, pitch, run } = shape
  const turned = turnAll(outline, -angle).flatMap(([ring]) => ring)
  const minX = Math.min(...turned.map((p) => p[0])) - eave
  const minY = Math.min(...turned.map((p) => p[1])) - eave
  const w = Math.max(...turned.map((p) => p[0])) + eave - minX
  const h = Math.max(...turned.map((p) => p[1])) + eave - minY
  const step = Math.max(0.5, Math.max(w, h) / 90)
  const nx = Math.ceil(w / step)
  const ny = Math.ceil(h / step)
  const point = (i: number, j: number) => turn([minX + (w * i) / nx, minY + (h * j) / ny], angle)
  const at = (i: number, j: number): Corner => {
    const p = point(i, j)
    const from = toEdge(p, outline) + eave
    // Clear of the walls above by more than an eave, so a floor the same size shows no ledge.
    const clear = above ? -toEdge(p, above) - eave - 0.5 : Infinity
    return { x: p[0], y: p[1], z: pitch * Math.min(run, from), in: from, keep: Math.min(from, clear) }
  }
  const grid = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: ny + 1 }, (_, j) => at(i, j)))

  const position: number[] = []
  const uv: number[] = []
  const put = (c: Corner) => {
    position.push(c.x, c.y, c.z)
    uv.push(0, c.in)
  }
  const between = (a: Corner, b: Corner): Corner => {
    const t = a.keep / (a.keep - b.keep)
    const mix = (m: number, n: number) => m + (n - m) * t
    return { x: mix(a.x, b.x), y: mix(a.y, b.y), z: mix(a.z, b.z), in: mix(a.in, b.in), keep: 0 }
  }
  // The part of a triangle that is roof, as a fan.
  const triangle = (...corners: Corner[]) => {
    const kept = corners.flatMap((a, k) => {
      const b = corners[(k + 1) % corners.length]
      const own = a.keep >= 0 ? [a] : []
      return a.keep >= 0 !== b.keep >= 0 ? [...own, between(a, b)] : own
    })
    for (let k = 2; k < kept.length; k++) for (const c of [kept[0], kept[k - 1], kept[k]]) put(c)
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const [a, b, c, d] = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]
    if (Math.max(a.keep, b.keep, c.keep, d.keep) < 0) continue
    // Fold the square the way the roof folds there, so hips come out straight.
    // Only its height counts here, so the floor above is not asked about.
    const middle = pitch * Math.min(run, toEdge(point(i + 0.5, j + 0.5), outline) + eave)
    if (Math.abs((a.z + c.z) / 2 - middle) <= Math.abs((b.z + d.z) / 2 - middle)) {
      triangle(a, b, c)
      triangle(a, c, d)
    } else {
      triangle(a, b, d)
      triangle(b, c, d)
    }
  }
  if (position.length === 0) return null
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  return geo
}
