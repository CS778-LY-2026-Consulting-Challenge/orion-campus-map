// Walking routes to a building's entrance (#161, #162), along the campus's
// outdoor paths in the University map's routing graph (the graph entrances.ts
// reads). The start is chosen by hand on the map: no location is asked for.
// A route only follows the paths: where none joins the start to the building,
// there is no route, never a straight line.
import type { LngLat, Shape } from '../shared/types'
import { ENTRANCE, NEAR, inShape, toOutline, type RouteGraph } from './entrances'
import { describeLeg, directions, fromPathAt, lineMetres, nearestPath, shortest, type Leg, type Network } from './paths'

/** A campus's outdoor paths, and the building entrances that open onto them. */
export type WalkingPaths = Network & {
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

/** One step of the directions. */
export type Step =
  | { kind: 'leave'; code: string; floor: string }
  | Leg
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

/** The shortest walk from `start` to an entrance of building `to`. */
export function findRoute(walking: WalkingPaths, start: RouteStart, to: string): Route | NoRoute {
  if (start.building === to) return { found: false, reason: 'already-there' }
  const targets = new Map(walking.doors.filter((d) => d.code === to).map((d) => [d.point, d.floor]))
  if (targets.size === 0) return { found: false, reason: 'no-doors' }

  // From inside a building with entrances on the paths, the walk leaves by one of them.
  const exits = new Map(walking.doors.filter((d) => d.code === start.building).map((d) => [d.point, d.floor]))
  const access = exits.size ? null : nearestPath(walking, start.point)
  if (!exits.size && (!access || access.metres > MAX_APPROACH)) return { found: false, reason: 'too-far' }
  const sources = access ? fromPathAt(access) : [...exits.keys()].map((point) => ({ point, cost: 0 }))

  const walk = shortest(walking, sources, new Set(targets.keys()))
  if (!walk) return { found: false, reason: 'not-connected' }
  const line = [...(access ? [access.at] : []), ...walk.points.map((p) => walking.points[p])]
  const stairs = [...(access ? [access.path.stairs] : []), ...walk.stairs]
  const end = walk.points[walk.points.length - 1]
  const total = lineMetres(line)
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

/** A step in words, with buildings named by `nameOf`. */
export function describeStep(step: Step, nameOf: (code: string) => string): string {
  switch (step.kind) {
    case 'leave': return `Leave ${nameOf(step.code)} by its level ${step.floor} entrance`
    case 'arrive': return `Arrive at the level ${step.floor} entrance of ${nameOf(step.code)}`
    default: return describeLeg(step)
  }
}
