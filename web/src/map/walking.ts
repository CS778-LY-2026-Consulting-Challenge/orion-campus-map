// Walking routes to a building's entrance (#161, #162), along the campus's
// outdoor paths in the University map's routing graph (the graph entrances.ts
// reads). The start is chosen by hand on the map: no location is asked for.
// A route only follows the paths: where none joins the start to the building,
// there is no route, never a straight line.
import type { LngLat, Shape } from '../shared/types'
import { ENTRANCE, NEAR, inShape, metres, toOutline, type RouteGraph } from './entrances'

/** A campus's outdoor paths, and the building entrances that open onto them. */
export type WalkingPaths = {
  points: LngLat[]
  /** Paths between two points; `stairs` paths are outdoor steps. */
  paths: { from: number; to: number; metres: number; stairs: boolean }[]
  /** An entrance of building `code` at point `point`, on the floor named `floor`. */
  doors: { point: number; code: string; floor: string }[]
}

/** A building, with its floors' names by their level in the map source. */
export type PathBuilding = { code: string; shape: Shape; floors: Record<string, string> }

/** The outdoor part of a routing graph, with each building's entrances on it. */
export function walkingPaths(graph: RouteGraph, buildings: PathBuilding[]): WalkingPaths {
  const index = new Map<number, number>()
  const points: LngLat[] = []
  const own = (node: number) => {
    let i = index.get(node)
    if (i === undefined) {
      i = points.length
      index.set(node, i)
      points.push(graph.nodes[node].point)
    }
    return i
  }
  const paths = graph.edges.filter((e) => e.outside).map((e) => ({ from: own(e.from), to: own(e.to), metres: e.metres, stairs: e.stairs }))
  const doors = [...index].flatMap(([node, point]) => {
    const { barrier, level, point: at } = graph.nodes[node]
    if (barrier !== ENTRANCE) return []
    return buildings.flatMap((b) => {
      const floor = b.floors[String(level)]
      return floor !== undefined && (inShape(at, b.shape) || toOutline(at, b.shape) <= NEAR) ? [{ point, code: b.code, floor }] : []
    })
  })
  return { points, paths, doors }
}

/** Where a walk starts: a point chosen on the map, and the building it is in, if any. */
export type RouteStart = { point: LngLat; building: string | null }

export type Compass = 'north' | 'north-east' | 'east' | 'south-east' | 'south' | 'south-west' | 'west' | 'north-west'
export type Turn = 'straight' | 'slight-left' | 'left' | 'sharp-left' | 'slight-right' | 'right' | 'sharp-right'

/** One step of the directions. `stairs` says the stretch takes outdoor steps. */
export type Step =
  | { kind: 'leave'; code: string; floor: string }
  | { kind: 'head'; towards: Compass; metres: number; stairs: boolean }
  | { kind: 'turn'; turn: Turn; metres: number; stairs: boolean }
  | { kind: 'arrive'; code: string; floor: string }

export type Route = {
  found: true
  /** The walk, along the paths. */
  line: LngLat[]
  /** From the chosen point to the nearest path, when it is off the paths. Not part of the walk. */
  approach: [LngLat, LngLat] | null
  metres: number
  minutes: number
  steps: Step[]
  /** The entrance the walk ends at. */
  door: LngLat
}

/** Why there is no route: the building has no entrance on the paths, the start is too far from them, nothing joins the two, or the start is in the building. */
export type NoRoute = { found: false; reason: 'no-doors' | 'too-far' | 'not-connected' | 'already-there' }

/** How far a start can be from the nearest path, in metres. */
export const MAX_APPROACH = 80
/** Metres walked in a minute, about 4.8 km/h. */
const WALK_PER_MINUTE = 80
/** Bends smaller than this, in metres, are not turns. */
const BEND = 3
/** Stretches shorter than this, in metres, are folded into the next one. */
const SHORT = 8
/** Changes of direction smaller than this, in degrees, carry straight on. */
const STRAIGHT = 25

/** The shortest walk from `start` to an entrance of building `to`. */
export function findRoute(walking: WalkingPaths, start: RouteStart, to: string): Route | NoRoute {
  if (start.building === to) return { found: false, reason: 'already-there' }
  const targets = new Map(walking.doors.filter((d) => d.code === to).map((d) => [d.point, d.floor]))
  if (targets.size === 0) return { found: false, reason: 'no-doors' }

  // From inside a building with entrances on the paths, the walk leaves by one of them.
  const exits = new Map(walking.doors.filter((d) => d.code === start.building).map((d) => [d.point, d.floor]))
  const access = exits.size ? null : nearestPath(walking, start.point)
  if (!exits.size && (!access || access.metres > MAX_APPROACH)) return { found: false, reason: 'too-far' }
  const sources = access
    ? [{ point: access.path.from, cost: access.t * access.path.metres }, { point: access.path.to, cost: (1 - access.t) * access.path.metres }]
    : [...exits.keys()].map((point) => ({ point, cost: 0 }))

  const walk = shortest(walking, sources, targets)
  if (!walk) return { found: false, reason: 'not-connected' }
  const line = [...(access ? [access.at] : []), ...walk.points.map((p) => walking.points[p])]
  const stairs = [...(access ? [access.path.stairs] : []), ...walk.stairs]
  const end = walk.points[walk.points.length - 1]
  const total = line.slice(1).reduce((sum, p, i) => sum + metres(line[i], p), 0)
  const steps: Step[] = [
    ...(access ? [] : [{ kind: 'leave' as const, code: start.building!, floor: exits.get(walk.points[0])! }]),
    ...directions(line, stairs),
    { kind: 'arrive', code: to, floor: targets.get(end)! },
  ]
  return {
    found: true,
    line,
    approach: access && access.metres > 2 ? [start.point, access.at] : null,
    metres: total,
    minutes: Math.max(1, Math.round(total / WALK_PER_MINUTE)),
    steps,
    door: walking.points[end],
  }
}

type XY = [number, number]

/** Plan metres around `origin`, x east and y north. */
function localTo(origin: LngLat) {
  const perLng = 111_320 * Math.cos((origin[1] * Math.PI) / 180)
  return ([lng, lat]: LngLat): XY => [(lng - origin[0]) * perLng, (lat - origin[1]) * 111_320]
}

/** Where `p` meets segment a–b: how far along (0 to 1), and how far away. */
function onSegment(p: XY, a: XY, b: XY) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)))
  return { t, distance: Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]) }
}

/** The path nearest a point, and the place on it. */
function nearestPath(walking: WalkingPaths, point: LngLat) {
  const local = localTo(point)
  let best: { path: WalkingPaths['paths'][number]; t: number; metres: number } | null = null
  for (const path of walking.paths) {
    const { t, distance } = onSegment([0, 0], local(walking.points[path.from]), local(walking.points[path.to]))
    if (!best || distance < best.metres) best = { path, t, metres: distance }
  }
  if (!best) return null
  const [a, b] = [walking.points[best.path.from], walking.points[best.path.to]]
  return { ...best, at: [a[0] + (b[0] - a[0]) * best.t, a[1] + (b[1] - a[1]) * best.t] as LngLat }
}

const linked = new WeakMap<WalkingPaths, Map<number, { to: number; metres: number; stairs: boolean }[]>>()

/** Each point's paths, both ways. */
function linksOf(walking: WalkingPaths) {
  let links = linked.get(walking)
  if (!links) {
    links = new Map()
    for (const { from, to, metres: m, stairs } of walking.paths) {
      for (const [a, b] of [[from, to], [to, from]]) {
        const list = links.get(a) ?? []
        list.push({ to: b, metres: m, stairs })
        links.set(a, list)
      }
    }
    linked.set(walking, links)
  }
  return links
}

/** The shortest walk along the paths from any source to any target (Dijkstra), or null. */
function shortest(walking: WalkingPaths, sources: { point: number; cost: number }[], targets: Map<number, string>) {
  const links = linksOf(walking)
  const cost = new Map<number, number>()
  const previous = new Map<number, { from: number; stairs: boolean }>()
  const queue = new Heap()
  for (const { point, cost: c } of sources) {
    if (c < (cost.get(point) ?? Infinity)) {
      cost.set(point, c)
      queue.push(point, c)
    }
  }
  const done = new Set<number>()
  while (queue.size) {
    const point = queue.pop()
    if (done.has(point)) continue
    done.add(point)
    if (targets.has(point)) {
      const points = [point]
      const stairs: boolean[] = []
      for (let step = previous.get(point); step; step = previous.get(step.from)) {
        points.unshift(step.from)
        stairs.unshift(step.stairs)
      }
      return { points, stairs }
    }
    for (const link of links.get(point) ?? []) {
      const c = cost.get(point)! + link.metres
      if (c < (cost.get(link.to) ?? Infinity)) {
        cost.set(link.to, c)
        previous.set(link.to, { from: point, stairs: link.stairs })
        queue.push(link.to, c)
      }
    }
  }
  return null
}

/** A small binary heap of points by cost, cheapest first. */
class Heap {
  private items: { point: number; cost: number }[] = []
  get size() {
    return this.items.length
  }
  push(point: number, cost: number) {
    const items = this.items
    items.push({ point, cost })
    for (let i = items.length - 1; i > 0;) {
      const up = (i - 1) >> 1
      if (items[up].cost <= items[i].cost) break
      ;[items[up], items[i]] = [items[i], items[up]]
      i = up
    }
  }
  pop(): number {
    const items = this.items
    const top = items[0]
    const last = items.pop()!
    if (items.length) {
      items[0] = last
      for (let i = 0; ;) {
        const [l, r] = [2 * i + 1, 2 * i + 2]
        let least = i
        if (l < items.length && items[l].cost < items[least].cost) least = l
        if (r < items.length && items[r].cost < items[least].cost) least = r
        if (least === i) break
        ;[items[least], items[i]] = [items[i], items[least]]
        i = least
      }
    }
    return top.point
  }
}

/** The points of a line that keep its shape, within `tolerance` metres (Douglas–Peucker). */
function corners(pts: XY[], tolerance: number): number[] {
  const kept = new Set([0, pts.length - 1])
  const stack: [number, number][] = [[0, pts.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()!
    let worst = -1
    let far = tolerance
    for (let i = a + 1; i < b; i++) {
      const { distance } = onSegment(pts[i], pts[a], pts[b])
      if (distance > far) {
        far = distance
        worst = i
      }
    }
    if (worst >= 0) {
      kept.add(worst)
      stack.push([a, worst], [worst, b])
    }
  }
  return [...kept].sort((x, y) => x - y)
}

const bearing = (a: XY, b: XY) => ((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 360) % 360
/** The change from one direction to another, in degrees: positive to the right. */
const change = (from: number, to: number) => ((to - from + 540) % 360) - 180

/** The walk as directions: a heading, then a turn at each corner. `stairs` flags each piece of the line. */
function directions(line: LngLat[], stairs: boolean[]): Step[] {
  if (line.length < 2) return []
  const pts = line.map(localTo(line[0]))
  const length = (i: number) => Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])
  const kept = corners(pts, BEND)
  type Leg = { in: number; out: number; metres: number; stairs: boolean }
  let legs: Leg[] = kept.slice(1).map((end, k) => {
    const start = kept[k]
    const along = bearing(pts[start], pts[end])
    let m = 0
    for (let i = start; i < end; i++) m += length(i)
    return { in: along, out: along, metres: m, stairs: stairs.slice(start, end).some(Boolean) }
  }).filter((leg) => leg.metres > 0)
  // A short stretch is part of the next one (the last, of the one before), so small jogs are not turns.
  for (let k = 0; k < legs.length && legs.length > 1;) {
    if (legs[k].metres >= SHORT) {
      k++
      continue
    }
    const [short] = legs.splice(k, 1)
    const into = legs[Math.min(k, legs.length - 1)]
    into.metres += short.metres
    into.stairs ||= short.stairs
  }
  // Nearly straight on is one stretch.
  legs = legs.reduce<Leg[]>((all, leg) => {
    const last = all[all.length - 1]
    if (last && Math.abs(change(last.out, leg.in)) < STRAIGHT) {
      last.metres += leg.metres
      last.out = leg.out
      last.stairs ||= leg.stairs
    } else all.push({ ...leg })
    return all
  }, [])
  return legs.map((leg, k): Step => k === 0
    ? { kind: 'head', towards: compass(leg.in), metres: leg.metres, stairs: leg.stairs }
    : { kind: 'turn', turn: turnOf(change(legs[k - 1].out, leg.in)), metres: leg.metres, stairs: leg.stairs })
}

const COMPASS: Compass[] = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
const compass = (degrees: number): Compass => COMPASS[Math.round(degrees / 45) % 8]

function turnOf(degrees: number): Turn {
  const size = Math.abs(degrees)
  if (size < STRAIGHT) return 'straight'
  const side = degrees > 0 ? 'right' : 'left'
  return size < 60 ? `slight-${side}` : size < 135 ? side : `sharp-${side}`
}

/** A distance as people say it: to 5 m when short, to 10 m, then in kilometres. */
export function distance(m: number): string {
  if (m < 50) return `${Math.max(5, Math.round(m / 5) * 5)} m`
  if (m < 1000) return `${Math.round(m / 10) * 10} m`
  return `${(m / 1000).toFixed(1)} km`
}

const TURN_WORDS: Record<Turn, string> = {
  straight: 'Continue straight',
  'slight-left': 'Bear left',
  left: 'Turn left',
  'sharp-left': 'Turn sharp left',
  'slight-right': 'Bear right',
  right: 'Turn right',
  'sharp-right': 'Turn sharp right',
}

/** A step in words, with buildings named by `nameOf`. */
export function describeStep(step: Step, nameOf: (code: string) => string): string {
  const steps = (s: { stairs: boolean }) => (s.stairs ? ', taking the steps' : '')
  switch (step.kind) {
    case 'leave': return `Leave ${nameOf(step.code)} by its level ${step.floor} entrance`
    case 'head': return `Head ${step.towards} for ${distance(step.metres)}${steps(step)}`
    case 'turn': return step.turn === 'straight'
      ? `Continue straight for ${distance(step.metres)}${steps(step)}`
      : `${TURN_WORDS[step.turn]} and walk ${distance(step.metres)}${steps(step)}`
    case 'arrive': return `Arrive at the level ${step.floor} entrance of ${nameOf(step.code)}`
  }
}
