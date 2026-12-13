// Walking routes to a building's entrance (#161, #162), along the campus's
// outdoor paths in the University map's routing graph (the graph entrances.ts
// reads). The start is chosen by hand on the map: no location is asked for.
// A route only follows the paths: where none joins the start to the building,
// there is no route, never a straight line.
import type { LngLat, Shape } from '../shared/types'
import { ENTRANCE, NEAR, inShape, metres, toOutline, type RouteGraph } from './entrances'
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

/**
 * One end of a walk: a point (tapped on the map, the student's position, or a
 * building's own point), and the building it is in, if any. A building with
 * entrances on the paths is left or reached by one of them.
 */
export type RouteEnd = { point: LngLat; building: string | null }

/** One step of the directions. */
export type Step =
  | { kind: 'leave'; code: string; floor: string }
  | Leg
  /** At an entrance of the building, on its floor. */
  | { kind: 'arrive'; code: string; floor: string }
  /** By a building whose entrances are not on the paths. */
  | { kind: 'near'; code: string }
  /** At a point on the map. */
  | { kind: 'reach' }

export type Route = {
  found: true
  /** The walk, along the paths. */
  line: LngLat[]
  /** From the start to the nearest path, and from the path to the end, when they are off the paths. Not part of the walk. */
  approach: [LngLat, LngLat] | null
  after: [LngLat, LngLat] | null
  metres: number
  minutes: number
  steps: Step[]
  /** Where the walk ends: an entrance, or the end's point. */
  end: LngLat
}

/** Why there is no route: one end is too far from the paths, nothing joins the two, or both ends are in the same place. */
export type NoRoute = { found: false; reason: 'too-far' | 'not-connected' | 'already-there' }

/** How far an end can be from the nearest path, in metres. */
export const MAX_APPROACH = 80
/** Ends closer than this, in metres, are the same place. */
const SAME_PLACE = 10
/** Metres walked in a minute, about 4.8 km/h. */
const WALK_PER_MINUTE = 80

/** How a walk joins the paths at one end: by the building's entrances, or from its point to the nearest path. */
function join(walking: WalkingPaths, end: RouteEnd) {
  const doors = new Map(walking.doors.filter((d) => d.code === end.building).map((d) => [d.point, d.floor]))
  if (doors.size) return { doors, access: null, points: [...doors.keys()].map((point) => ({ point, cost: 0 })) }
  const access = nearestPath(walking, end.point)
  if (!access || access.metres > MAX_APPROACH) return null
  return { doors, access, points: fromPathAt(access) }
}

/** The shortest walk between two ends. */
export function findRoute(walking: WalkingPaths, from: RouteEnd, to: RouteEnd): Route | NoRoute {
  const sameBuilding = from.building !== null && from.building === to.building
  if (sameBuilding || (from.building === null && to.building === null && metres(from.point, to.point) < SAME_PLACE)) return { found: false, reason: 'already-there' }
  const [start, end] = [join(walking, from), join(walking, to)]
  if (!start || !end) return { found: false, reason: 'too-far' }

  const walk = shortest(walking, start.points, new Set(end.points.map((p) => p.point)))
  if (!walk) return { found: false, reason: 'not-connected' }
  const line = [...(start.access ? [start.access.at] : []), ...walk.points.map((p) => walking.points[p]), ...(end.access ? [end.access.at] : [])]
  const stairs = [...(start.access ? [start.access.path.stairs] : []), ...walk.stairs, ...(end.access ? [end.access.path.stairs] : [])]
  const last = walk.points[walk.points.length - 1]
  const total = lineMetres(line)
  const arrival: Step = end.doors.size ? { kind: 'arrive', code: to.building!, floor: end.doors.get(last)! }
    : to.building !== null ? { kind: 'near', code: to.building } : { kind: 'reach' }
  return {
    found: true,
    line,
    approach: start.access && start.access.metres > 2 ? [from.point, start.access.at] : null,
    after: end.access && end.access.metres > 2 ? [end.access.at, to.point] : null,
    metres: total,
    minutes: Math.max(1, Math.round(total / WALK_PER_MINUTE)),
    steps: [
      ...(start.doors.size ? [{ kind: 'leave' as const, code: from.building!, floor: start.doors.get(walk.points[0])! }] : []),
      ...directions(line, stairs),
      arrival,
    ],
    end: end.access ? to.point : walking.points[last],
  }
}

/** A step in words, with buildings named by `nameOf`. */
export function describeStep(step: Step, nameOf: (code: string) => string): string {
  switch (step.kind) {
    case 'leave': return `Leave ${nameOf(step.code)} by its level ${step.floor} entrance`
    case 'arrive': return `Arrive at the level ${step.floor} entrance of ${nameOf(step.code)}`
    case 'near': return `Arrive by ${nameOf(step.code)}`
    case 'reach': return 'Arrive at your destination'
    default: return describeLeg(step)
  }
}
