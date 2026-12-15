// Walking inside a building: from an entrance, a lift, the stairs or a spot
// chosen on a floor, to a room or a facility on the same floor or another one
// (#311), taking the lift or the stairs between floors. The paths are the
// building's part of the University map's routing graph. Nobody's position is
// known indoors, so the start is always chosen by hand. Turns name something
// the student can see nearby, such as the lift or a café (#310).
import type { Facility, LngLat, Room, Shape } from '../shared/types'
import { NEAR, inShape, metres, toOutline, type Entrance, type RouteGraph } from './entrances'
import { compassFrom, describeLeg, directions, fromPathAt, lineMetres, nearestPath, walkBetween, type Compass, type Join, type Leg, type Network } from './paths'

export type PlaceKind = 'entrance' | 'lift' | 'stairs'

/** A building's paths on each floor, and the lifts and stairs between floors. */
export type IndoorPaths = Network & {
  /** The floor each point is on, by floor ID. */
  floors: string[]
  /** The building's floors from the bottom up. */
  levels: { id: string; name: string }[]
  /** A ride in a lift, or a flight of stairs, from a point on one floor to one on the next floor up or down. */
  links: { from: number; to: number; kind: 'lift' | 'stairs' }[]
  /** Where a walk can start: each floor's entrances, lifts and stairs. `to` names the building an entrance links to. */
  places: { point: number; kind: PlaceKind; to: string | null }[]
}

/** A building's floors by their level in the map source, with their names and outlines. */
export type IndoorBuilding = { code: string; floors: Record<string, { name: string; shape: Shape }> }

/** Lifts, stairs or doorways this close together, in metres, are one place. */
const SAME_PLACE = 3
/** Separate pieces of a floor's paths whose ends come this close, in metres, are joined: the map source leaves gaps of up to about 3 m. */
const JOIN_GAP = 3
/** How far a chosen spot can be from the floor's paths, in metres. */
const MAX_APPROACH = 15
/** How far a facility, or a room the paths do not enter, can be from the paths, in metres. */
const NEAR_TARGET = 8
/**
 * What changing floor costs, as metres of walking: a flight of stairs, and a lift's wait
 * plus each floor it rides. A student takes the stairs for one floor and the lift for two or more.
 */
const STAIRS_PER_FLOOR = 25
const LIFT_WAIT = 40
const LIFT_PER_FLOOR = 2
/** How close to a turn, in metres, something must be to name it there. */
const LANDMARK_NEAR = 5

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
  paths.push(...gapsClosed(points, floors, paths))
  // A lift or a stairway between floors often ends at a copy of a point on the floor's paths, in the
  // same place: the walk goes on from that point.
  const kept = (n: number) => {
    const known = index.get(n)
    if (known !== undefined) return known
    let best: number | undefined
    let nearest = SAME_PLACE
    points.forEach((p, i) => {
      const m = floors[i] === floorOf.get(n) ? metres(p, graph.nodes[n].point) : Infinity
      if (m < nearest) [best, nearest] = [i, m]
    })
    return best
  }
  const links: IndoorPaths['links'] = []
  const linked = new Set<string>()
  for (const e of between) {
    const [from, to] = [kept(e.from), kept(e.to)]
    // The map source has only lifts and steps between floors.
    const kind = e.lift ? 'lift' : 'stairs'
    const key = `${Math.min(from ?? -1, to ?? -1)}:${Math.max(from ?? -1, to ?? -1)}:${kind}`
    if (from === undefined || to === undefined || linked.has(key)) continue
    linked.add(key)
    links.push({ from, to, kind })
  }
  const bottomUp = Object.entries(building.floors)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([, floor]) => ({ id: `${building.code}-${floor.name}`, name: floor.name }))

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
    for (const link of links) if (link.kind === kind) for (const at of [link.from, link.to]) add(at, kind, null)
  }
  return { points, paths, floors, levels: bottomUp, links, places }
}

/**
 * Paths across the small gaps the map source leaves between pieces of a floor's paths, such as
 * a lift's landing 1.5 m short of the corridor: on each floor, each pair of pieces is joined where
 * they come closest, if that is within JOIN_GAP.
 */
function gapsClosed(points: LngLat[], floors: string[], paths: IndoorPaths['paths']): IndoorPaths['paths'] {
  const piece = points.map((_, i) => i)
  const find = (i: number): number => (piece[i] === i ? i : (piece[i] = find(piece[i])))
  for (const { from, to } of paths) piece[find(from)] = find(to)
  const closest = new Map<string, { from: number; to: number; metres: number }>()
  for (let a = 0; a < points.length; a++) {
    for (let b = a + 1; b < points.length; b++) {
      if (floors[a] !== floors[b] || find(a) === find(b)) continue
      const m = metres(points[a], points[b])
      if (m > JOIN_GAP) continue
      const key = `${Math.min(find(a), find(b))}:${Math.max(find(a), find(b))}`
      if (m < (closest.get(key)?.metres ?? Infinity)) closest.set(key, { from: a, to: b, metres: m })
    }
  }
  return [...closest.values()].map((gap) => ({ ...gap, stairs: false }))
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
 * One end of a walk: one of the building's places (by its index in `places`),
 * or an area: a room (its shape), a facility or a spot tapped on a floor (a
 * point), named for the directions.
 */
export type IndoorEnd = { place: number } | { kind: 'room' | 'facility' | 'spot'; floorId: string; shape: Shape | null; point: LngLat; name: string }

/** Something a student can see on a floor, named at the turns beside it, such as 'the lift' or a café. */
export type Landmark = { floorId: string; name: string; shape: Shape | null; point: LngLat }

/** A change of floor: by lift or stairs, up or down, how many floors, and the floor it reaches. */
export type FloorChange = { kind: 'floor'; by: 'lift' | 'stairs'; up: boolean; floors: number; floorId: string; name: string }

export type IndoorStep =
  /** Leave a room, or start at a place or a spot. */
  | { kind: 'from'; name: string; room: boolean }
  /** A stretch on a floor; a turn may name something seen there. */
  | (Leg & { landmark?: string })
  | FloorChange
  | { kind: 'reach'; name: string }

export type IndoorRoute = {
  found: true
  /** The walk on each floor, in the order it is walked: one for a walk on one floor. */
  legs: { floorId: string; line: LngLat[] }[]
  /**
   * From a chosen spot to the nearest path, on the first floor, and from the path to a spot the walk
   * goes to, on the last, when they are off the paths. Not part of the walk.
   */
  before: [LngLat, LngLat] | null
  after: [LngLat, LngLat] | null
  /** How far it walks, on all its floors. */
  metres: number
  steps: IndoorStep[]
}

/**
 * Why there is no route: the paths do not reach a room or facility, a tapped spot is too far from
 * them, nothing joins the two, only a way with stairs joins them when stairs are avoided, or both
 * ends are the same place.
 */
export type NoIndoorRoute = { found: false; reason: 'no-paths' | 'too-far' | 'not-connected' | 'stairs-only' | 'already-there' }

/** The floor an end is on. */
const floorOfEnd = (indoor: IndoorPaths, end: IndoorEnd) => ('place' in end ? indoor.floors[indoor.places[end.place].point] : end.floorId)

function join(indoor: IndoorPaths, end: IndoorEnd, avoidStairs: boolean): Join | NoIndoorRoute {
  if ('place' in end) return { points: [{ point: indoor.places[end.place].point, cost: 0 }], access: null }
  const { floorId } = end
  // A room the paths enter is left or reached at any of its points.
  const inside = end.shape ? [...indoor.points.keys()].filter((i) => indoor.floors[i] === floorId && inShape(indoor.points[i], end.shape!)) : []
  if (inside.length) return { points: inside.map((point) => ({ point, cost: 0 })), access: null }
  // A room or facility must be beside a path; a tapped spot may be further off one.
  const spot = end.kind === 'spot'
  const access = nearestPath(indoor, end.point, (path) => indoor.floors[path.from] === floorId && !(avoidStairs && path.stairs))
  if (!access || access.metres > (spot ? MAX_APPROACH : NEAR_TARGET)) return { found: false, reason: spot ? 'too-far' : 'no-paths' }
  return { points: fromPathAt(access), access }
}

/** Whether two ends are the same place: the same entrance, lift or stairs, or the same room, facility or spot. */
function samePlace(a: IndoorEnd, b: IndoorEnd) {
  if ('place' in a || 'place' in b) return 'place' in a && 'place' in b && a.place === b.place
  return a.kind === b.kind && a.floorId === b.floorId && metres(a.point, b.point) < 1
}

/** The name of a place for the directions, such as 'the west entrance' or 'the lift'. */
export function placeName(indoor: IndoorPaths, index: number): string {
  const place = indoor.places[index]
  if (place.kind !== 'entrance') return `the ${place.kind}`
  return place.to ? `the entrance from ${place.to}` : `the ${sideOf(indoor, place.point)} entrance`
}

type FloorsNetwork = Network & { floors: string[]; stops: number }
const networks = new WeakMap<IndoorPaths, Map<boolean, FloorsNetwork>>()

/**
 * The paths to search: those on each floor, and the stairs (unless they are avoided) and lifts
 * between floors. Each lift's point on a floor has a stop beside it (from `stops` on), reached at
 * half the wait each way, so a ride waits once however many floors it passes.
 */
function floorsNetwork(indoor: IndoorPaths, avoidStairs: boolean): FloorsNetwork {
  const built = networks.get(indoor) ?? new Map<boolean, FloorsNetwork>()
  networks.set(indoor, built)
  const known = built.get(avoidStairs)
  if (known) return known
  const points = [...indoor.points]
  const floors = [...indoor.floors]
  const paths = indoor.paths.filter((path) => !(avoidStairs && path.stairs))
  const stops = new Map<number, number>()
  const stop = (point: number) => {
    let at = stops.get(point)
    if (at === undefined) {
      at = points.length
      stops.set(point, at)
      points.push(indoor.points[point])
      floors.push(indoor.floors[point])
      paths.push({ from: point, to: at, metres: LIFT_WAIT / 2, stairs: false })
    }
    return at
  }
  for (const link of indoor.links) {
    if (link.kind === 'lift') paths.push({ from: stop(link.from), to: stop(link.to), metres: LIFT_PER_FLOOR, stairs: false })
    else if (!avoidStairs) paths.push({ from: link.from, to: link.to, metres: STAIRS_PER_FLOOR, stairs: true })
  }
  const network = { points, floors, paths, stops: indoor.points.length }
  built.set(avoidStairs, network)
  return network
}

export type IndoorOptions = {
  /** Walk only where there are no stairs or steps, taking lifts between floors. */
  avoidStairs?: boolean
  /** What may be named at the turns. */
  landmarks?: Landmark[]
}

/** The shortest walk between two ends, on one floor or across floors. */
export function findIndoorRoute(indoor: IndoorPaths, from: IndoorEnd, to: IndoorEnd, { avoidStairs = false, landmarks = [] }: IndoorOptions = {}): IndoorRoute | NoIndoorRoute {
  if (samePlace(from, to)) return { found: false, reason: 'already-there' }
  const start = join(indoor, from, avoidStairs)
  if ('found' in start) return start
  const end = join(indoor, to, avoidStairs)
  if ('found' in end) return end
  const network = floorsNetwork(indoor, avoidStairs)
  const walk = walkBetween(network, start, end)
  if (!walk) {
    const withStairs = avoidStairs && findIndoorRoute(indoor, from, to).found
    return { found: false, reason: withStairs ? 'stairs-only' : 'not-connected' }
  }
  // The walk's points, each on its floor; a lift's stops are where a ride begins and ends.
  const first = floorOfEnd(indoor, from)
  const last = floorOfEnd(indoor, to)
  const corners = walk.points.length
    ? [
      ...(start.access ? [{ at: start.access.at, floorId: first, stop: false }] : []),
      ...walk.points.map((p) => ({ at: network.points[p], floorId: network.floors[p], stop: p >= network.stops })),
      ...(end.access ? [{ at: end.access.at, floorId: last, stop: false }] : []),
    ]
    : walk.line.map((at) => ({ at, floorId: first, stop: false }))
  const { floors: segments, changes } = byFloor(indoor, corners, walk.stairs)

  const off = (end: IndoorEnd, access: Join['access']) => access && 'point' in end && !end.shape && access.metres > 1 ? access : null
  const before = off(from, start.access)
  const after = off(to, end.access)
  const name = (end: IndoorEnd) => ('place' in end ? placeName(indoor, end.place) : end.name)
  const ends = new Set([name(from), name(to)])
  const seen = landmarks.filter((landmark) => !ends.has(landmark.name))
  return {
    found: true,
    legs: segments.map(({ floorId, line }) => ({ floorId, line })),
    before: before && 'point' in from ? [from.point, before.at] : null,
    after: after && 'point' in to ? [after.at, to.point] : null,
    metres: segments.reduce((sum, { line }) => sum + lineMetres(line), 0),
    steps: [
      { kind: 'from', name: name(from), room: 'kind' in from && from.kind === 'room' },
      ...segments.flatMap(({ floorId, line, stairs }, k) => [
        ...namedOnce(directions(line, stairs).map((leg) => withLandmark(leg, seen.filter((landmark) => landmark.floorId === floorId)))),
        ...(changes[k] ? [changes[k]] : []),
      ]),
      { kind: 'reach', name: name(to) },
    ],
  }
}

/**
 * A walk's points split into the walk on each floor, and the changes of floor between them. A
 * change by lift boards at a stop and leaves at one; by stairs it goes from floor to floor.
 */
function byFloor(indoor: IndoorPaths, corners: { at: LngLat; floorId: string; stop: boolean }[], stairs: boolean[]) {
  const floors = [{ floorId: corners[0].floorId, line: [corners[0].at], stairs: [] as boolean[] }]
  const changes: FloorChange[] = []
  // Set by `settle` too, so its type is given in full.
  let change = null as { by: 'lift' | 'stairs'; from: string; to: string } | null
  // A change ends where the walk goes on along a floor, which starts there.
  const settle = (at: LngLat) => {
    if (!change) return
    const order = (id: string) => indoor.levels.findIndex((level) => level.id === id)
    const climbed = order(change.to) - order(change.from)
    changes.push({ kind: 'floor', by: change.by, up: climbed > 0, floors: Math.abs(climbed), floorId: change.to, name: indoor.levels[order(change.to)]?.name ?? '' })
    floors.push({ floorId: change.to, line: [at], stairs: [] })
    change = null
  }
  for (let i = 0; i + 1 < corners.length; i++) {
    const [a, b] = [corners[i], corners[i + 1]]
    if (a.floorId !== b.floorId) {
      const by = a.stop || b.stop ? 'lift' : 'stairs'
      if (change && change.by !== by) settle(a.at)
      change = change ? { ...change, to: b.floorId } : { by, from: a.floorId, to: b.floorId }
    } else if (a.stop || b.stop) {
      // Into a lift, or out of it at the floor it reached.
      if (a.stop && !b.stop) settle(b.at)
    } else {
      settle(a.at)
      const floor = floors[floors.length - 1]
      floor.line.push(b.at)
      floor.stairs.push(stairs[i])
    }
  }
  settle(corners[corners.length - 1].at)
  return { floors, changes }
}

/** A stretch that turns beside something the student can see names it. */
function withLandmark(leg: Leg & { at: LngLat }, landmarks: Landmark[]): Leg & { landmark?: string } {
  const { at, ...stretch } = leg
  if (stretch.kind !== 'turn' || stretch.turn === 'straight') return stretch
  const away = (landmark: Landmark) => (landmark.shape ? (inShape(at, landmark.shape) ? 0 : toOutline(at, landmark.shape)) : metres(at, landmark.point))
  const nearest = landmarks.map((landmark) => ({ landmark, metres: away(landmark) }))
    .filter(({ metres }) => metres <= LANDMARK_NEAR)
    .sort((a, b) => a.metres - b.metres)[0]
  return nearest ? { ...stretch, landmark: nearest.landmark.name } : stretch
}

/** A landmark named at one turn is not named again at the next. */
function namedOnce(legs: (Leg & { landmark?: string })[]) {
  return legs.map((leg, k) => {
    if (!leg.landmark || legs[k - 1]?.landmark !== leg.landmark) return leg
    const { landmark: _, ...plain } = leg
    return plain
  })
}

/** What can be named at turns: lifts, stairs, toilets, cafés and services from the map, and the team's facilities. */
export function landmarksOf(rooms: Room[], facilities: Facility[]): Landmark[] {
  const fromRooms = rooms.flatMap((room): Landmark[] => {
    const name = room.kind === 'lift' ? 'the lift'
      : room.kind === 'stairs' ? 'the stairs'
      : room.kind === 'toilet' ? 'the toilets'
      // Food and service rooms are signed by their names, such as a café or the pharmacy.
      : (room.kind === 'food' || room.kind === 'service') && room.name !== room.code ? room.name
      : null
    return name ? [{ floorId: room.floorId, name, shape: room.shape, point: room.point }] : []
  })
  const many = (one: string, quantity: number) => (quantity > 1 ? `the ${one}s` : `the ${one}`)
  const fromFacilities = facilities.flatMap((facility): Landmark[] => {
    const name = facility.type === 'microwave' ? many('microwave', facility.quantity)
      : facility.type === 'printer' ? many('printer', facility.quantity)
      : facility.type === 'vending' ? many('vending machine', facility.quantity)
      : facility.type === 'water' ? 'the water fountain'
      : null
    return name ? [{ floorId: facility.floorId, name, shape: null, point: facility.point }] : []
  })
  return [...fromRooms, ...fromFacilities]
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
    case 'floor': {
      const way = step.up ? 'up' : 'down'
      const count = step.by === 'stairs' && step.floors > 1 ? ` ${step.floors} floors` : ''
      return `Take the ${step.by} ${way}${count} to Floor ${step.name}`
    }
    default: return describeLeg(step, true, step.landmark)
  }
}
