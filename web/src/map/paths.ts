// Walks along a network of paths from the University map's routing graph,
// shared by the walking routes outside (walking.ts) and inside a floor
// (indoorRoute.ts): the shortest walk, the path nearest a point, and the
// walk as directions.
import type { LngLat } from '../shared/types'

/** Points, and the paths between them; `stairs` paths are steps. */
export type Network = {
  points: LngLat[]
  paths: { from: number; to: number; metres: number; stairs: boolean }[]
}
export type NetworkPath = Network['paths'][number]

export type Compass = 'north' | 'north-east' | 'east' | 'south-east' | 'south' | 'south-west' | 'west' | 'north-west'
export type Turn = 'straight' | 'slight-left' | 'left' | 'sharp-left' | 'slight-right' | 'right' | 'sharp-right'

/** A stretch of the walk: the first sets off in a direction, each later one turns from the last. `stairs` says it takes steps. */
export type Leg =
  | { kind: 'head'; towards: Compass; metres: number; stairs: boolean }
  | { kind: 'turn'; turn: Turn; metres: number; stairs: boolean }

/** Bends smaller than this, in metres, are not turns. */
const BEND = 3
/** Stretches shorter than this, in metres, are folded into the next one. */
const SHORT = 8
/** Changes of direction smaller than this, in degrees, carry straight on. */
const STRAIGHT = 25

export type XY = [number, number]

/** Plan metres around `origin`, x east and y north. */
export function localTo(origin: LngLat) {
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

/** The path nearest a point, among those `allowed`, and the place on it, `metres` away. */
export function nearestPath(network: Network, point: LngLat, allowed: (path: NetworkPath) => boolean = () => true) {
  const local = localTo(point)
  let best: { path: NetworkPath; t: number; metres: number } | null = null
  for (const path of network.paths) {
    if (!allowed(path)) continue
    const { t, distance } = onSegment([0, 0], local(network.points[path.from]), local(network.points[path.to]))
    if (!best || distance < best.metres) best = { path, t, metres: distance }
  }
  if (!best) return null
  const [a, b] = [network.points[best.path.from], network.points[best.path.to]]
  return { ...best, at: [a[0] + (b[0] - a[0]) * best.t, a[1] + (b[1] - a[1]) * best.t] as LngLat }
}

/** Where a walk can set off from a place on a path: either end, at the cost of getting there. */
export function fromPathAt({ path, t }: { path: NetworkPath; t: number }) {
  return [{ point: path.from, cost: t * path.metres }, { point: path.to, cost: (1 - t) * path.metres }]
}

const linked = new WeakMap<Network, Map<number, { to: number; metres: number; stairs: boolean }[]>>()

/** Each point's paths, both ways. */
function linksOf(network: Network) {
  let links = linked.get(network)
  if (!links) {
    links = new Map()
    for (const { from, to, metres, stairs } of network.paths) {
      for (const [a, b] of [[from, to], [to, from]]) {
        const list = links.get(a) ?? []
        list.push({ to: b, metres, stairs })
        links.set(a, list)
      }
    }
    linked.set(network, links)
  }
  return links
}

/**
 * The shortest walk along the paths from any source to any target (Dijkstra),
 * each with what it costs to get to it or on from it: its points, whether each
 * step between them takes stairs, and its whole cost. Null when no path joins
 * them.
 */
function shortest(network: Network, sources: { point: number; cost: number }[], targets: ReadonlyMap<number, number>) {
  const links = linksOf(network)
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
  // A target reached first is not the best end while getting on from it costs more than
  // getting to another: the search goes on until nothing cheaper is left to reach.
  let best: { point: number; total: number } | null = null
  while (queue.size) {
    const { point, cost: reached } = queue.pop()
    if (best && reached >= best.total) break
    if (done.has(point)) continue
    done.add(point)
    const onward = targets.get(point)
    if (onward !== undefined && reached + onward < (best?.total ?? Infinity)) best = { point, total: reached + onward }
    for (const link of links.get(point) ?? []) {
      const c = reached + link.metres
      if (c < (cost.get(link.to) ?? Infinity)) {
        cost.set(link.to, c)
        previous.set(link.to, { from: point, stairs: link.stairs })
        queue.push(link.to, c)
      }
    }
  }
  if (!best) return null
  const points = [best.point]
  const stairs: boolean[] = []
  for (let step = previous.get(best.point); step; step = previous.get(step.from)) {
    points.unshift(step.from)
    stairs.unshift(step.stairs)
  }
  return { points, stairs, cost: best.total }
}

/**
 * How a walk joins the paths at one end: the points it leaves or reaches them
 * by, each with what the stretch to it costs, and, for an end off the paths'
 * points, the place on the path it joins at.
 */
export type Join = { points: { point: number; cost: number }[]; access: NonNullable<ReturnType<typeof nearestPath>> | null }

/**
 * The shortest walk between two ends: its line, whether each piece of it takes
 * stairs, the paths' points it passes, and those it starts and ends at (none,
 * and null, for a walk along a single path, between two places on it). Null
 * when no path joins them.
 */
export function walkBetween(network: Network, start: Join, end: Join) {
  const walk = shortest(network, start.points, new Map(end.points.map((p) => [p.point, p.cost])))
  // Two ends on the same path can just walk along it.
  const along = start.access && end.access && start.access.path === end.access.path ? Math.abs(start.access.t - end.access.t) * start.access.path.metres : null
  if (start.access && end.access && along !== null && along <= (walk?.cost ?? Infinity)) {
    return { line: [start.access.at, end.access.at], stairs: [start.access.path.stairs], points: [], first: null, last: null }
  }
  if (!walk) return null
  return {
    line: [...(start.access ? [start.access.at] : []), ...walk.points.map((p) => network.points[p]), ...(end.access ? [end.access.at] : [])],
    stairs: [...(start.access ? [start.access.path.stairs] : []), ...walk.stairs, ...(end.access ? [end.access.path.stairs] : [])],
    points: walk.points,
    first: walk.points[0],
    last: walk.points[walk.points.length - 1],
  }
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
  pop(): { point: number; cost: number } {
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
    return top
  }
}

/** The length of a line, in metres. */
export function lineMetres(line: LngLat[]) {
  if (line.length < 2) return 0
  const local = localTo(line[0])
  const pts = line.map(local)
  return pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0)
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

/**
 * A walk along `line` as directions: a heading, then a turn at each corner.
 * `stairs` flags each piece of the line. Each stretch says where it starts (`at`),
 * which for a turn is its corner.
 */
export function directions(line: LngLat[], stairs: boolean[]): (Leg & { at: LngLat })[] {
  if (line.length < 2) return []
  const pts = line.map(localTo(line[0]))
  const length = (i: number) => Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])
  const kept = corners(pts, BEND)
  type Stretch = { in: number; out: number; metres: number; stairs: boolean; at: LngLat }
  let legs: Stretch[] = kept.slice(1).map((end, k) => {
    const start = kept[k]
    const along = bearing(pts[start], pts[end])
    let m = 0
    for (let i = start; i < end; i++) m += length(i)
    return { in: along, out: along, metres: m, stairs: stairs.slice(start, end).some(Boolean), at: line[start] }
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
  legs = legs.reduce<Stretch[]>((all, leg) => {
    const last = all[all.length - 1]
    if (last && Math.abs(change(last.out, leg.in)) < STRAIGHT) {
      last.metres += leg.metres
      last.out = leg.out
      last.stairs ||= leg.stairs
    } else all.push({ ...leg })
    return all
  }, [])
  return legs.map((leg, k): Leg & { at: LngLat } => k === 0
    ? { kind: 'head', towards: compass(leg.in), metres: leg.metres, stairs: leg.stairs, at: leg.at }
    : { kind: 'turn', turn: turnOf(change(legs[k - 1].out, leg.in)), metres: leg.metres, stairs: leg.stairs, at: leg.at })
}

const COMPASS: Compass[] = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
const compass = (degrees: number): Compass => COMPASS[Math.round(degrees / 45) % 8]

/** Which way `to` lies from `from`, by the compass. */
export function compassFrom(from: LngLat, to: LngLat): Compass {
  return compass(bearing([0, 0], localTo(from)(to)))
}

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

/**
 * A stretch in words. Outside, the first sets off by the compass; inside a
 * building, where nobody knows which way north is, it just says how far. A turn
 * at something the student can see names it (`landmark`, such as 'the lift').
 */
export function describeLeg(leg: Leg, indoors = false, landmark?: string): string {
  const steps = leg.stairs ? ', taking the steps' : ''
  if (leg.kind === 'head') return indoors ? `Walk ${distance(leg.metres)}${steps}` : `Head ${leg.towards} for ${distance(leg.metres)}${steps}`
  if (leg.turn === 'straight') return `Continue straight for ${distance(leg.metres)}${steps}`
  return `${TURN_WORDS[leg.turn]}${landmark ? ` at ${landmark}` : ''} and walk ${distance(leg.metres)}${steps}`
}
