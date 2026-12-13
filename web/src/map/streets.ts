// Public streets for walking routes. The University's routing graph has the
// campus's own paths but few of the streets between them (#161): Grafton Road,
// for one, is missing, so a walk to its entrances went the long way round.
// The streets come from OpenStreetMap, in the same OpenFreeMap tiles the
// outdoor map draws (credited on the map). Each street is joined to the
// campus paths close beside it.
import type { LngLat } from '../shared/types'
import { localTo, type Network, type XY } from './paths'
import type { WalkingPaths } from './walking'

/** A street or footpath from the base map, as a line; `stairs` for steps. */
export type StreetLine = { points: LngLat[]; stairs: boolean }

/** The base map's kinds of line that people walk along (OpenMapTiles `transportation` classes). */
const WALKED = new Set(['primary', 'secondary', 'tertiary', 'minor', 'service', 'track', 'path'])
/** Footpaths that are indoors or are station platforms, which the campus graph already has or a walk never uses. */
const NOT_OUTSIDE = new Set(['corridor', 'platform'])

/** Whether people may walk along a line with these base-map properties. */
export function walkable(props: Record<string, unknown>): boolean {
  if (!WALKED.has(String(props.class)) || NOT_OUTSIDE.has(String(props.subclass))) return false
  if (props.foot === 'no') return false
  // A private way is out unless people on foot are let in.
  return props.access !== 'no' || props.foot === 'yes' || props.foot === 'designated'
}

/** Street points this close together, in metres, are one point: the tiles cut a street into pieces. */
const SAME = 1
/** A campus point this close to a street, in metres, is joined to it. */
const BESIDE = 8

/** The walking paths with the streets added, each joined to the campus points beside it. */
export function withStreets(walking: WalkingPaths, lines: StreetLine[]): WalkingPaths {
  if (!walking.points.length || !lines.length) return walking
  const local = localTo(walking.points[0])
  const points = [...walking.points]
  const paths: Network['paths'] = [...walking.paths]
  const plan: XY[] = points.map(local)

  // Street points, found again by a grid of cells SAME metres across.
  const cells = new Map<string, number[]>()
  const cellOf = ([x, y]: XY, size: number) => [Math.floor(x / size), Math.floor(y / size)]
  const streetPoint = (p: LngLat): number => {
    const xy = local(p)
    const [cx, cy] = cellOf(xy, SAME)
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      for (const i of cells.get(`${cx + dx},${cy + dy}`) ?? []) if (Math.hypot(plan[i][0] - xy[0], plan[i][1] - xy[1]) < SAME) return i
    }
    points.push(p)
    plan.push(xy)
    const key = `${cx},${cy}`
    cells.set(key, [...(cells.get(key) ?? []), points.length - 1])
    return points.length - 1
  }
  const segments: { a: number; b: number; stairs: boolean }[] = []
  for (const line of lines) {
    const ids = line.points.map(streetPoint)
    for (let k = 1; k < ids.length; k++) if (ids[k] !== ids[k - 1]) segments.push({ a: ids[k - 1], b: ids[k], stairs: line.stairs })
  }

  // Each campus point beside a street is joined to the nearest place on it, which splits the street there.
  const GRID = 25
  const near = new Map<string, number[]>()
  segments.forEach(({ a, b }, s) => {
    const [x0, y0] = cellOf([Math.min(plan[a][0], plan[b][0]) - BESIDE, Math.min(plan[a][1], plan[b][1]) - BESIDE], GRID)
    const [x1, y1] = cellOf([Math.max(plan[a][0], plan[b][0]) + BESIDE, Math.max(plan[a][1], plan[b][1]) + BESIDE], GRID)
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) near.set(`${x},${y}`, [...(near.get(`${x},${y}`) ?? []), s])
  })
  const splits = new Map<number, { t: number; campus: number }[]>()
  for (let campus = 0; campus < walking.points.length; campus++) {
    const p = plan[campus]
    const [cx, cy] = cellOf(p, GRID)
    let best: { s: number; t: number; d: number } | null = null
    for (const s of near.get(`${cx},${cy}`) ?? []) {
      const [a, b] = [plan[segments[s].a], plan[segments[s].b]]
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)))
      const d = Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1])
      if (d <= BESIDE && (!best || d < best.d)) best = { s, t, d }
    }
    if (best) splits.set(best.s, [...(splits.get(best.s) ?? []), { t: best.t, campus }])
  }

  const length = (i: number, j: number) => Math.hypot(plan[j][0] - plan[i][0], plan[j][1] - plan[i][1])
  segments.forEach(({ a, b, stairs }, s) => {
    let from = a
    for (const { t, campus } of (splits.get(s) ?? []).sort((m, n) => m.t - n.t)) {
      const [pa, pb] = [points[a], points[b]]
      const at: LngLat = [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t]
      points.push(at)
      plan.push(local(at))
      const mid = points.length - 1
      paths.push({ from, to: mid, metres: length(from, mid), stairs }, { from: mid, to: campus, metres: length(mid, campus), stairs: false })
      from = mid
    }
    paths.push({ from, to: b, metres: length(from, b), stairs })
  })
  return { points, paths, doors: walking.doors }
}
