// Where a building's entrances lead, read from the campus's routing graph
// (the paths behind the University map's directions). The graph marks each
// building entrance as a gate; following its paths shows whether it opens to
// the outside or into another building.
import type { LngLat, Shape } from '../shared/types'

/** The routing graph: points on the paths, and the paths between them. */
export type RouteGraph = {
  /** `level` is the floor's level in the map source; `barrier` says what kind of gate a point is, if any. */
  nodes: { point: LngLat; level: number; barrier: string }[]
  /** `outside` paths run outdoors, on the campus; `stairs` paths are steps, and `lift` paths ride a lift. */
  edges: { from: number; to: number; outside: boolean; stairs: boolean; lift: boolean; metres: number }[]
}

/** An entrance of a building: to the outside, or into the building `to`. */
export type Entrance = { level: number; point: LngLat; to: { code: string; name: string } | null }

type Building = { code: string; shape: Shape }
type Neighbour = Building & { name: string }

/** The map source marks building entrances with this kind of gate. */
export const ENTRANCE = 'gatebuilding'
/** A gate this close to the building's outline, in metres, is one of its entrances. */
export const NEAR = 4
/** How far along indoor paths, in metres, a link into another building is followed. */
const FOLLOW = 20
/** Gates this close together on a floor are one doorway. */
const SAME_DOORWAY = 3

const METRES_PER_DEGREE = 111_320

function inRing([x, y]: LngLat, ring: LngLat[]) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
export const inShape = (p: LngLat, shape: Shape) => shape.some(([outer, ...holes]) => inRing(p, outer) && !holes.some((h) => inRing(p, h)))

/** Metres between two points, close together. */
export function metres(a: LngLat, b: LngLat) {
  const perLng = METRES_PER_DEGREE * Math.cos((a[1] * Math.PI) / 180)
  return Math.hypot((a[0] - b[0]) * perLng, (a[1] - b[1]) * METRES_PER_DEGREE)
}

/** Metres from a point to the nearest edge of a shape. */
export function toOutline(p: LngLat, shape: Shape) {
  const perLng = METRES_PER_DEGREE * Math.cos((p[1] * Math.PI) / 180)
  const local = ([lng, lat]: LngLat) => [(lng - p[0]) * perLng, (lat - p[1]) * METRES_PER_DEGREE]
  let best = Infinity
  for (const polygon of shape) for (const ring of polygon) for (let k = 1; k < ring.length; k++) {
    const [ax, ay] = local(ring[k - 1])
    const [bx, by] = local(ring[k])
    const dx = bx - ax
    const dy = by - ay
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)))
    best = Math.min(best, Math.hypot(ax + dx * t, ay + dy * t))
  }
  return best
}

/** The building's entrances on its floors at `levels`, each doorway once. */
export function findEntrances(graph: RouteGraph, building: Building & { levels: number[] }, neighbours: Neighbour[]): Entrance[] {
  const levels = new Set(building.levels)
  const paths = new Map<number, RouteGraph['edges']>()
  for (const edge of graph.edges) for (const [a, b] of [[edge.from, edge.to], [edge.to, edge.from]]) {
    const list = paths.get(a) ?? []
    list.push({ ...edge, from: a, to: b })
    paths.set(a, list)
  }

  /** The building an indoor path from gate `start` leads into, if any. */
  const leadsInto = (start: number): Neighbour | null => {
    const reached = new Map([[start, 0]])
    const queue = [start]
    while (queue.length) {
      const from = queue.shift()!
      for (const edge of paths.get(from) ?? []) {
        if (edge.outside) continue
        const far = reached.get(from)! + edge.metres
        if (far > FOLLOW || (reached.get(edge.to) ?? Infinity) <= far) continue
        reached.set(edge.to, far)
        const { point } = graph.nodes[edge.to]
        if (!inShape(point, building.shape)) {
          const into = neighbours.find((n) => n.code !== building.code && inShape(point, n.shape))
          if (into) return into
        }
        queue.push(edge.to)
      }
    }
    return null
  }

  const entrances: Entrance[] = []
  graph.nodes.forEach((node, i) => {
    if (node.barrier !== ENTRANCE || !levels.has(node.level)) return
    if (!inShape(node.point, building.shape) && toOutline(node.point, building.shape) > NEAR) return
    const into = leadsInto(i)
    const outside = (paths.get(i) ?? []).some((edge) => edge.outside)
    if (!into && !outside) return
    const to = into ? { code: into.code, name: into.name } : null
    const known = entrances.some((e) => e.level === node.level && e.to?.code === to?.code && metres(e.point, node.point) < SAME_DOORWAY)
    if (!known) entrances.push({ level: node.level, point: node.point, to })
  })
  return entrances
}
