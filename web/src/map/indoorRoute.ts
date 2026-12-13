// Walking inside a building, on one floor: from an entrance, a lift, the
// stairs or a spot chosen on the floor, to a room or a facility on the same
// floor. The paths are the building's part of the University map's routing
// graph. Nobody's position is known indoors, so the start is always chosen by
// hand. Walks between floors are left out: a route never changes floor.
import type { LngLat, Shape } from '../shared/types'
import { NEAR, inShape, metres, toOutline, type Entrance, type RouteGraph } from './entrances'
import { compassFrom, describeLeg, directions, fromPathAt, lineMetres, nearestPath, walkBetween, type Compass, type Join, type Leg, type Network } from './paths'

export type PlaceKind = 'entrance' | 'lift' | 'stairs'

/** A building's paths on each floor. */
export type IndoorPaths = Network & {
  /** The floor each point is on, by floor ID. */
  floors: string[]
  /** Where a walk can start: each floor's entrances, lifts and stairs. `to` names the building an entrance links to. */
  places: { point: number; kind: PlaceKind; to: string | null }[]
}

/** A building's floors by their level in the map source, with their names and outlines. */
export type IndoorBuilding = { code: string; floors: Record<string, { name: string; shape: Shape }> }

/** Lifts, stairs or doorways this close together, in metres, are one place. */
const SAME_PLACE = 3
/** How far a chosen spot can be from the floor's paths, in metres. */
const MAX_APPROACH = 15
/** How far a facility, or a room the paths do not enter, can be from the paths, in metres. */
const NEAR_TARGET = 8

/** The building's paths on its floors, with its entrances (from findEntrances), lifts and stairs. */
export function indoorPaths(graph: RouteGraph, building: IndoorBuilding, entrances: Entrance[]): IndoorPaths {
  const levels = new Map(Object.entries(building.floors).map(([level, floor]) => [Number(level), {
    id: `${building.code}-${floor.name}`, shape: floor.shape, box: boxAround(floor.shape),
  }]))
  // The graph's points on each floor, inside the floor or at its edge, by their number in the graph.
  const floorOf = new Map<number, string>()
  graph.nodes.forEach((node, n) => {
    const floor = levels.get(node.level)
    if (!floor || !floor.box(node.point)) return
    if (inShape(node.point, floor.shape) || toOutline(node.point, floor.shape) <= NEAR) floorOf.set(n, floor.id)
  })
  // Paths on one floor are kept; a path between floors marks a lift or a stairway at both ends.
  const onFloor = graph.edges.filter((e) => !e.outside && floorOf.has(e.from) && floorOf.get(e.from) === floorOf.get(e.to))
  const between = graph.edges.filter((e) => !e.outside && floorOf.has(e.from) && floorOf.has(e.to) && floorOf.get(e.from) !== floorOf.get(e.to))
  // Only points on a floor's paths are kept. The graph also has points with no path on their floor,
  // such as copies of a lift's points that only link to the lift, which a walk could never reach.
  const index = new Map<number, number>()
  const points: LngLat[] = []
  const floors: string[] = []
  const own = (n: number) => {
    let i = index.get(n)
    if (i === undefined) {
      i = points.length
      index.set(n, i)
      points.push(graph.nodes[n].point)
      floors.push(floorOf.get(n)!)
    }
    return i
  }
  const paths = onFloor.map((e) => ({ from: own(e.from), to: own(e.to), metres: e.metres, stairs: e.stairs }))

  const places: IndoorPaths['places'] = []
  const add = (point: number, kind: PlaceKind, to: string | null) => {
    const known = places.some((p) => p.kind === kind && p.to === to && floors[p.point] === floors[point] && metres(points[p.point], points[point]) < SAME_PLACE)
    if (!known) places.push({ point, kind, to })
  }
  for (const entrance of entrances) {
    const floor = levels.get(entrance.level)
    const at = floor && points.findIndex((p, i) => floors[i] === floor.id && metres(p, entrance.point) < 1)
    if (at !== undefined && at >= 0) add(at, 'entrance', entrance.to?.name ?? null)
  }
  for (const kind of ['lift', 'stairs'] as const) {
    for (const e of between) {
      if ((kind === 'lift') !== e.lift) continue
      for (const n of [e.from, e.to]) {
        const at = index.get(n)
        if (at !== undefined) add(at, kind, null)
      }
    }
  }
  return { points, paths, floors, places }
}

/** Whether a point is in the box round a shape, with a few metres to spare. */
function boxAround(shape: Shape) {
  const all = shape.flat(2)
  const spare = 0.0001
  const [minX, maxX] = [Math.min(...all.map((p) => p[0])) - spare, Math.max(...all.map((p) => p[0])) + spare]
  const [minY, maxY] = [Math.min(...all.map((p) => p[1])) - spare, Math.max(...all.map((p) => p[1])) + spare]
  return ([x, y]: LngLat) => x >= minX && x <= maxX && y >= minY && y <= maxY
}

/**
 * One end of a walk on a floor: one of the building's places (by its index in
 * `places`), or an area: a room (its shape), a facility or a spot tapped on
 * the floor (a point), named for the directions.
 */
export type IndoorEnd = { place: number } | { kind: 'room' | 'facility' | 'spot'; floorId: string; shape: Shape | null; point: LngLat; name: string }

export type IndoorStep =
  /** Leave a room, or start at a place or a spot. */
  | { kind: 'from'; name: string; room: boolean }
  | Leg
  | { kind: 'reach'; name: string }

export type IndoorRoute = {
  found: true
  floorId: string
  line: LngLat[]
  /** From a chosen spot to the nearest path, and from the path to a spot the walk goes to, when they are off the paths. Not part of the walk. */
  before: [LngLat, LngLat] | null
  after: [LngLat, LngLat] | null
  metres: number
  steps: IndoorStep[]
}

/**
 * Why there is no route: the paths do not reach a room or facility, a tapped spot is too far from
 * them, nothing joins the two on this floor, or both ends are the same place.
 */
export type NoIndoorRoute = { found: false; reason: 'no-paths' | 'too-far' | 'not-connected' | 'already-there' }

function join(indoor: IndoorPaths, end: IndoorEnd, floorId: string): Join | NoIndoorRoute {
  if ('place' in end) return { points: [{ point: indoor.places[end.place].point, cost: 0 }], access: null }
  // A room the paths enter is left or reached at any of its points.
  const inside = end.shape ? [...indoor.points.keys()].filter((i) => indoor.floors[i] === floorId && inShape(indoor.points[i], end.shape!)) : []
  if (inside.length) return { points: inside.map((point) => ({ point, cost: 0 })), access: null }
  // A room or facility must be beside a path; a tapped spot may be further off one.
  const spot = end.kind === 'spot'
  const access = nearestPath(indoor, end.point, (path) => indoor.floors[path.from] === floorId)
  if (!access || access.metres > (spot ? MAX_APPROACH : NEAR_TARGET)) return { found: false, reason: spot ? 'too-far' : 'no-paths' }
  return { points: fromPathAt(access), access }
}

/** Whether two ends are the same place: the same entrance, lift or stairs, or the same room, facility or spot. */
function samePlace(a: IndoorEnd, b: IndoorEnd) {
  if ('place' in a || 'place' in b) return 'place' in a && 'place' in b && a.place === b.place
  return a.kind === b.kind && metres(a.point, b.point) < 1
}

/** The name of a place for the directions, such as 'the west entrance' or 'the lift'. */
export function placeName(indoor: IndoorPaths, index: number): string {
  const place = indoor.places[index]
  if (place.kind !== 'entrance') return `the ${place.kind}`
  return place.to ? `the entrance from ${place.to}` : `the ${sideOf(indoor, place.point)} entrance`
}

/** The shortest walk on floor `floorId` between two ends. */
export function findIndoorRoute(indoor: IndoorPaths, from: IndoorEnd, to: IndoorEnd, floorId: string): IndoorRoute | NoIndoorRoute {
  if (samePlace(from, to)) return { found: false, reason: 'already-there' }
  const start = join(indoor, from, floorId)
  if ('found' in start) return start
  const end = join(indoor, to, floorId)
  if ('found' in end) return end
  const walk = walkBetween(indoor, start, end)
  if (!walk) return { found: false, reason: 'not-connected' }
  const { line, stairs } = walk
  const off = (end: IndoorEnd, access: Join['access']) => access && 'point' in end && !end.shape && access.metres > 1 ? access : null
  const before = off(from, start.access)
  const after = off(to, end.access)
  const name = (end: IndoorEnd) => ('place' in end ? placeName(indoor, end.place) : end.name)
  return {
    found: true,
    floorId,
    line,
    before: before && 'point' in from ? [from.point, before.at] : null,
    after: after && 'point' in to ? [after.at, to.point] : null,
    metres: lineMetres(line),
    steps: [
      { kind: 'from', name: name(from), room: 'kind' in from && from.kind === 'room' },
      ...directions(line, stairs),
      { kind: 'reach', name: name(to) },
    ],
  }
}

/** Which side of its floor a point is on, seen from the middle of the floor's paths. */
function sideOf(indoor: IndoorPaths, point: number): Compass {
  const here = [...indoor.points.keys()].filter((i) => indoor.floors[i] === indoor.floors[point])
  const middle: LngLat = [0, 1].map((k) => here.reduce((sum, i) => sum + indoor.points[i][k], 0) / here.length) as LngLat
  return compassFrom(middle, indoor.points[point])
}

const capital = (words: string) => words[0].toUpperCase() + words.slice(1)

/**
 * The places to offer as the other end of a walk on floor `floorId`: each
 * entrance, and the lift and the stairs nearest `near`, by their index in `places`.
 */
export function placeChoices(indoor: IndoorPaths, floorId: string, near: LngLat): { place: number; label: string }[] {
  const here = indoor.places.map((place, index) => ({ place, index })).filter(({ place }) => indoor.floors[place.point] === floorId)
  const nearest = (kind: PlaceKind) => here.filter(({ place }) => place.kind === kind)
    .sort((a, b) => metres(indoor.points[a.place.point], near) - metres(indoor.points[b.place.point], near))[0]
  const lift = nearest('lift')
  const stairs = nearest('stairs')
  // Entrances are told apart by the side of the floor they are on, or by the building they link to,
  // and numbered where two are on the same side.
  const seen = new Map<string, number>()
  const entrances = here.filter(({ place }) => place.kind === 'entrance').map(({ index }) => {
    const label = capital(placeName(indoor, index).replace(/^the /, ''))
    const n = (seen.get(label) ?? 0) + 1
    seen.set(label, n)
    return { place: index, label: n > 1 ? `${label} ${n}` : label }
  })
  return [
    ...entrances,
    ...(lift ? [{ place: lift.index, label: 'Nearest lift' }] : []),
    ...(stairs ? [{ place: stairs.index, label: 'Nearest stairs' }] : []),
  ]
}

/** A step in words. */
export function describeIndoorStep(step: IndoorStep): string {
  switch (step.kind) {
    case 'from': return step.room ? `Leave ${step.name}` : `Start at ${step.name}`
    case 'reach': return `Arrive at ${step.name}`
    default: return describeLeg(step, true)
  }
}
