// The map module's data entry point (#119). Map data enters the app only here:
// it is checked with Zod, then converted to the shared types. Code inside the
// app trusts those types.
//
// Source: the read-only MapsIndoors data behind maps.auckland.ac.nz, the same
// anonymous requests the public map page makes (#80, #79). The data stays in
// memory; nothing is stored or copied into the repository.
import { z } from 'zod'
import type { Building, BuildingData, Floor, LngLat, Room, RoomKind, Shape, ToiletType } from '../shared/types'
import { readSaved, save } from './saved'
import { findEntrances, type RouteGraph } from './entrances'
import { walkingPaths, type WalkingPaths } from './walking'
import { walkable, withStreets, type StreetLine } from './streets'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { indoorPaths, type IndoorPaths } from './indoorRoute'
import { classifyRoom, isGenericName, placeSubtypeLabel } from '../shared/placeCategories'
import { roomKindLabels } from '../shared/placeLabels'

const SYNC_URL = 'https://api.mapsindoors.com/sync'
/** The credit for that data, shown with the map credits on the campus map and in the 3D view (#290). */
export const UNIVERSITY_CREDIT = 'Building and room data: University of Auckland (MapsIndoors)'
const SOLUTION = 'solutionId=auckland&v=5'

// Places the map never shows (#77, #92): childcare centres, and every floor
// with student accommodation. Waikohanga House is not a kōhanga reo, so the
// childcare names are matched in full.
const CHILDCARE = /early childhood|k[oō]hanga reo|\bECE\b/i
const ACCOMMODATION = 'Stud Residential Accom'

/** Map data that is missing or not in the expected shape. */
export class MapDataError extends Error {
  name = 'MapDataError'
}

const lngLat = z.tuple([z.number(), z.number()])
const ring = z.array(lngLat).min(4)
const polygon = z.object({ type: z.literal('Polygon'), coordinates: z.array(ring).min(1) })
const multiPolygon = z.object({ type: z.literal('MultiPolygon'), coordinates: z.array(z.array(ring).min(1)).min(1) })
const point = z.object({ type: z.literal('Point'), coordinates: lngLat })
const area = z.discriminatedUnion('type', [polygon, multiPolygon])

const sourceBuilding = z.object({
  id: z.string(),
  administrativeId: z.string(),
  venueId: z.string(),
  /** Index of the entrance floor, a key of `floors`. */
  defaultFloor: z.number().int(),
  buildingInfo: z.object({ name: z.string() }),
  geometry: area,
  /** Keyed by floor index, for example '-10', '0', '10'. */
  floors: z.record(
    z.string().regex(/^-?\d+$/),
    z.object({ id: z.string(), name: z.string(), geometry: area }),
  ),
})

const sourceLocation = z.object({
  id: z.string(),
  geometry: z.discriminatedUnion('type', [polygon, multiPolygon, point]),
  properties: z.object({
    name: z.string(),
    building: z.string().nullable(),
    /** Floor index, a key of the building's `floors`. */
    floor: z.string(),
    type: z.string(),
    locationType: z.string(),
    externalId: z.string().nullable(),
    description: z.string().nullable(),
    anchor: point,
    /** The source's browse categories, keyed by name; often empty, sometimes several (#300). */
    categories: z.record(z.string(), z.string()),
    /** Whether the source publishes the record on its own map: 3 yes, 1 no. */
    status: z.number().int(),
  }),
})

// The fields the outdoor map uses from each building and each campus
// (MapsIndoors calls campuses venues).
const sourceCampusBuilding = z.object({
  administrativeId: z.string(),
  venueId: z.string(),
  buildingInfo: z.object({ name: z.string() }),
  geometry: area,
  anchor: point,
})
const sourceCampus = z.object({
  id: z.string(),
  venueInfo: z.object({ name: z.string() }),
})

/** A building on the outdoor campus map (#125). */
export type CampusBuilding = Pick<Building, 'id' | 'code' | 'name' | 'shape'> & {
  /** Where its label and tap target go. */
  point: LngLat
}

/** A campus or research station, named on the outdoor map when zoomed out (#125). */
export type Campus = { name: string; point: LngLat }

/** Everything the outdoor map shows. */
export type CampusMapData = { buildings: CampusBuilding[]; campuses: Campus[] }

// Only the fields used to find the building and its locations in the full lists.
const buildingList = z.array(z.object({ administrativeId: z.string().nullable() }).loose())
const locationList = z.array(z.object({ properties: z.object({ building: z.string().nullable() }).loose() }).loose())

// Loads are shared while the page is open (#124): opening the same building
// twice, or the 3D view after the outdoor map, downloads nothing again. Saved
// copies (see saved.ts) are keyed with a version, so data saved by an older
// version of the app is not read.
const SAVED = 'v1'
const loaded = new Map<string, Promise<unknown>>()
function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  const known = loaded.get(key)
  if (known) return known as Promise<T>
  // A failed or cancelled load is forgotten, so the next attempt tries again.
  const loading = load().catch((error: unknown) => {
    loaded.delete(key)
    throw error
  })
  loaded.set(key, loading)
  return loading
}

// Shared loads are not cancelled when one caller stops waiting: another caller
// may still want the result. The signal only stops this caller's wait.
function until<T>(loading: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return loading
  return new Promise<T>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason)
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
    loading.then(resolve, reject)
  })
}

/** Loads one building's floors and rooms, for example `loadBuilding('315')` for Kate Edger. */
export function loadBuilding(code: string, signal?: AbortSignal): Promise<BuildingData> {
  return until(once(`building:${code}`, async () => {
    const key = `building:${code}:${SAVED}`
    const saved = check(z.object({ building: z.unknown(), locations: z.unknown() }).nullable(), await readSaved(key), `the saved copy of building ${code}`)
    if (saved) return toBuildingData(findBuilding([saved.building], code), saved.locations, code)
    const buildings = await buildingListJson()
    const building = findBuilding(buildings, code)
    const locations = await getJson(`${SYNC_URL}/locations?${SOLUTION}&venueId=${encodeURIComponent(building.venueId)}`)
    const data = toBuildingData(building, locations, code)
    // Save only this building's records: a few hundred of the campus's thousands.
    void save(key, { building: check(buildingList, buildings, 'the building list').find((b) => b.administrativeId === code), locations: ownLocations(locations, code) })
    return data
  }), signal)
}

function buildingListJson() {
  return once('building-list', () => getJson(`${SYNC_URL}/buildings?${SOLUTION}`))
}

function campusListJson() {
  return once('campus-list', () => getJson(`${SYNC_URL}/venues?${SOLUTION}`))
}

// The University's floor-plan pictures: MapsIndoors map tiles, one set per
// floor, drawn with the real walls and door openings. The 3D view reads the
// walls from them; the pictures stay in memory like the rest of the map data.
const sourcePlanCampus = z.object({
  id: z.string(),
  /** For example `https://…/{style}/l{floor}/z{z}/x{x}/y{y}.png`. */
  tilesUrl: z.string().startsWith('https://').includes('{floor}'),
  styles: z.array(z.object({ folder: z.string() })).min(1),
})

/** Where a building's floor-plan tiles are. */
export type FloorPlanSource = {
  /** Each floor's level in the tiles, by floor ID. */
  levels: Map<string, string>
  /** The address of one tile of the floor at `level`. */
  tile: (level: string, z: number, x: number, y: number) => string
}

// The routing graph behind the University map's directions, one per campus:
// points on the paths ([lat, lng] × 10⁷, the level, then mapped properties)
// and the paths between them ([from, to], then mapped properties). It is about
// 18 MB for the City Campus, so only what is found in it is saved.
const mapping = z.object({ properties: z.array(z.string()), values: z.array(z.array(z.string())) })
const sourceGraph = z.object({
  graphId: z.string(),
  nodeMapping: mapping,
  edgeMapping: mapping,
  nodeData: z.array(z.array(z.number()).min(3)),
  edgeData: z.array(z.tuple([z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()]), z.array(z.number())])),
})
const graphList = z.array(z.object({ graphId: z.string() }).loose())

function toRouteGraph(graph: z.infer<typeof sourceGraph>, what: string): RouteGraph {
  const barrier = graph.nodeMapping.properties.indexOf('barrier')
  const highway = graph.edgeMapping.properties.indexOf('highway')
  const context = graph.edgeMapping.properties.indexOf('context')
  const distance = graph.edgeMapping.properties.indexOf('distance')
  if (barrier < 0 || highway < 0 || context < 0 || distance < 0) throw new MapDataError(`Map data for ${what} has no barrier, highway, context or distance`)
  const outdoors = graph.edgeMapping.values[context].indexOf('OutsideOnVenue')
  const steps = graph.edgeMapping.values[highway].indexOf('steps')
  const elevator = graph.edgeMapping.values[highway].indexOf('elevator')
  // A path without a length, or to a point that is not there, would send the search round for ever.
  const points = graph.nodeData.length
  const broken = graph.edgeData.find(([[from, to], props]) => from >= points || to >= points || props.length <= Math.max(highway, context, distance) || !Number.isFinite(props[distance]) || props[distance] < 0)
  if (broken) throw new MapDataError(`Map data for ${what} has a path that is not valid: ${JSON.stringify(broken)}`)
  if (graph.nodeData.some((n) => n.length <= 3 + barrier)) throw new MapDataError(`Map data for ${what} has a point without its gate kind`)
  return {
    nodes: graph.nodeData.map((n) => ({ point: [n[1] / 1e7, n[0] / 1e7], level: n[2], barrier: graph.nodeMapping.values[barrier][n[3 + barrier]] ?? '' })),
    edges: graph.edgeData.map(([[from, to], props]) => ({ from, to, outside: props[context] === outdoors, stairs: props[highway] === steps, lift: props[highway] === elevator, metres: props[distance] / 1000 })),
  }
}

/** A building entrance on a floor: to the outside, or into another building. */
export type FloorEntrance = { floorId: string; point: LngLat; to: { code: string; name: string } | null }
const savedEntrances = z.array(z.object({ floorId: z.string(), point: lngLat, to: z.object({ code: z.string(), name: z.string() }).nullable() }))

/** Finds a building's entrances and where they lead, for example `loadEntrances('315')`. */
export function loadEntrances(code: string, signal?: AbortSignal): Promise<FloorEntrance[]> {
  return until(once(`entrances:${code}`, async () => {
    const key = `entrances:${code}:${SAVED}`
    const saved = check(savedEntrances.nullable(), await readSaved(key), `the saved entrances of building ${code}`)
    if (saved) return saved
    const buildings = await buildingListJson()
    const building = findBuilding(buildings, code)
    const graph = await campusGraph(building.venueId)
    const entrances = buildingEntrances(graph, building, buildings)
      .map((e): FloorEntrance => ({ floorId: `${code}-${building.floors[String(e.level)].name}`, point: e.point, to: e.to }))
    void save(key, entrances)
    return entrances
  }), signal)
}

/** A building's entrances on its floors, and the buildings they lead into. */
function buildingEntrances(graph: RouteGraph, building: z.infer<typeof sourceBuilding>, buildings: unknown) {
  // The map never shows a childcare centre (#77), so no entrance is said to lead into one.
  const neighbours = check(z.array(sourceCampusBuilding), buildings, 'the building list')
    .filter((b) => b.venueId === building.venueId && !CHILDCARE.test(b.buildingInfo.name))
    .map((b) => ({ code: b.administrativeId, name: buildingName(b.buildingInfo.name), shape: toShape(b.geometry) }))
  const levels = Object.keys(building.floors).map(Number)
  return findEntrances(graph, { code: building.administrativeId, shape: toShape(building.geometry), levels }, neighbours)
}

const savedIndoor = z.object({
  points: z.array(lngLat),
  floors: z.array(z.string()),
  paths: z.array(z.object({ from: z.number().int().nonnegative(), to: z.number().int().nonnegative(), metres: z.number().nonnegative(), stairs: z.boolean() })),
  levels: z.array(z.object({ id: z.string(), name: z.string() })),
  links: z.array(z.object({ from: z.number().int().nonnegative(), to: z.number().int().nonnegative(), kind: z.enum(['lift', 'stairs']) })),
  places: z.array(z.object({ point: z.number().int().nonnegative(), kind: z.enum(['entrance', 'lift', 'stairs']), to: z.string().nullable() })),
})

/** A building's paths on each floor and between floors, with its entrances, lifts and stairs, for walks inside it. */
export function loadIndoorPaths(code: string, signal?: AbortSignal): Promise<IndoorPaths> {
  return until(once(`indoor:${code}`, async () => {
    // Saved with the lifts and stairs between floors (#311); copies saved before them are not read.
    const key = `indoor:${code}:floors:${SAVED}`
    const saved = check(savedIndoor.nullable(), await readSaved(key), `the saved paths of building ${code}`)
    if (saved) return saved
    const buildings = await buildingListJson()
    const building = findBuilding(buildings, code)
    const graph = await campusGraph(building.venueId)
    const floors = Object.fromEntries(Object.entries(building.floors).map(([level, floor]) => [level, { name: floor.name, shape: toShape(floor.geometry) }]))
    const indoor = indoorPaths(graph, { code, floors }, buildingEntrances(graph, building, buildings))
    void save(key, indoor)
    return indoor
  }), signal)
}

// The base map's vector tiles (OpenFreeMap, OpenStreetMap data), read for their streets.
const BASE_TILES = 'https://tiles.openfreemap.org/planet'
const tileJson = z.object({ tiles: z.array(z.string().startsWith('https://').includes('{z}')).min(1) })
/** The zoom whose tiles have every street and footpath. */
const STREET_ZOOM = 14
/** How far past the campus paths streets are kept, in degrees (about 200 m). */
const STREET_MARGIN = 0.002

/** The streets and footpaths round some points, from the base map's tiles. */
async function loadStreets(points: LngLat[]): Promise<StreetLine[]> {
  if (!points.length) return []
  const { tiles: [template] } = check(tileJson, await getJson(BASE_TILES), 'the base map\'s tile list')
  const tileX = (lng: number) => Math.floor(((lng + 180) / 360) * 2 ** STREET_ZOOM)
  const tileY = (lat: number) => {
    const r = (lat * Math.PI) / 180
    return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** STREET_ZOOM)
  }
  const lngs = points.map((p) => p[0])
  const lats = points.map((p) => p[1])
  const [x0, x1] = [tileX(Math.min(...lngs) - STREET_MARGIN), tileX(Math.max(...lngs) + STREET_MARGIN)]
  const box = { west: Math.min(...lngs) - STREET_MARGIN, east: Math.max(...lngs) + STREET_MARGIN, south: Math.min(...lats) - STREET_MARGIN, north: Math.max(...lats) + STREET_MARGIN }
  const inBox = ([lng, lat]: LngLat) => lng >= box.west && lng <= box.east && lat >= box.south && lat <= box.north
  const [y0, y1] = [tileY(Math.max(...lats) + STREET_MARGIN), tileY(Math.min(...lats) - STREET_MARGIN)]
  const lines: StreetLine[] = []
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
    const url = template.replace('{z}', String(STREET_ZOOM)).replace('{x}', String(x)).replace('{y}', String(y))
    const response = await fetch(url)
    if (!response.ok) throw new MapDataError(`Base map tile request failed: ${response.status} for ${url}`)
    const layer = new VectorTile(new Pbf(new Uint8Array(await response.arrayBuffer()))).layers.transportation
    if (!layer) continue
    for (let i = 0; i < layer.length; i++) {
      const feature = layer.feature(i)
      // Lines only: squares and platforms are areas.
      if (feature.type !== 2 || !walkable(feature.properties)) continue
      const { geometry } = feature.toGeoJSON(x, y, STREET_ZOOM)
      const parts = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.type === 'MultiLineString' ? geometry.coordinates : []
      // Each stretch of the line inside the box round the campus.
      for (const part of parts) {
        let run: LngLat[] = []
        for (const [lng, lat] of [...part, [NaN, NaN]]) {
          if (inBox([lng, lat])) run.push([lng, lat])
          else {
            if (run.length > 1) lines.push({ points: run, stairs: feature.properties.subclass === 'steps' })
            run = []
          }
        }
      }
    }
  }
  return lines
}

/** Downloads a campus's routing graph. It is large, so it is not kept: callers save only what they find in it. */
async function campusGraph(venueId: string): Promise<RouteGraph> {
  const campuses = check(z.array(z.object({ id: z.string() }).loose()), await campusListJson(), 'the campus list')
  const campus = check(z.object({ graphId: z.string() }).loose(), campuses.find((c) => c.id === venueId), `campus ${venueId}`)
  const what = `the routing graph of campus ${venueId}`
  const raw = check(graphList, await getJson(`${SYNC_URL}/graph?${SOLUTION}`), 'the routing graphs').find((g) => g.graphId === campus.graphId)
  return toRouteGraph(check(sourceGraph, raw, what), what)
}

// The fields walking routes use from each building on a campus: its outline, and its floors' names by level.
const sourcePathBuilding = z.object({
  administrativeId: z.string(),
  buildingInfo: z.object({ name: z.string() }),
  geometry: area,
  floors: z.record(z.string(), z.object({ name: z.string() })),
})
const index = z.number().int().nonnegative()
const savedWalking = z.object({
  points: z.array(lngLat),
  paths: z.array(z.object({ from: index, to: index, metres: z.number().nonnegative(), stairs: z.boolean() })),
  doors: z.array(z.object({ point: index, code: z.string(), floor: z.string() })),
})

/** The outdoor paths of building `code`'s campus, with its buildings' entrances on them, for walking routes (#161). */
export function loadWalkingPaths(code: string, signal?: AbortSignal): Promise<WalkingPaths> {
  return until((async () => {
    // The building is often saved on the device already, by loadBuilding.
    const saved = check(z.object({ building: z.unknown() }).loose().nullable(), await readSaved(`building:${code}:${SAVED}`), `the saved copy of building ${code}`)
    const { venueId } = findBuilding(saved ? [saved.building] : await buildingListJson(), code)
    return once(`walking:${venueId}`, async () => {
      // With the streets (#161): copies saved before them are not read.
      const key = `walking:${venueId}:streets:${SAVED}`
      const known = check(savedWalking.nullable(), await readSaved(key), `the saved paths of campus ${venueId}`)
      if (known) return known
      const graph = await campusGraph(venueId)
      const listed = check(z.array(z.object({ venueId: z.string() }).loose()), await buildingListJson(), 'the building list').filter((b) => b.venueId === venueId)
      // The map never shows a childcare centre (#77), so no route leads to one.
      const buildings = check(z.array(sourcePathBuilding), listed, `the buildings of campus ${venueId}`)
        .filter((b) => !CHILDCARE.test(b.buildingInfo.name))
        .map((b) => ({ code: b.administrativeId, shape: toShape(b.geometry), floors: Object.fromEntries(Object.entries(b.floors).map(([level, floor]) => [level, floor.name])) }))
      const paths = walkingPaths(graph, buildings)
      // Without the streets the campus's own paths still make routes, only longer ones:
      // they are shown, but not saved, so the next visit tries the streets again.
      const streets = await loadStreets(paths.points).catch((error: unknown) => {
        console.warn('The streets could not be loaded', error)
        return null
      })
      if (!streets) return paths
      const walking = withStreets(paths, streets)
      void save(key, walking)
      return walking
    })
  })(), signal)
}

/** Finds the floor-plan tiles of a building's floors, for example `loadFloorPlanSource('315')`. */
export function loadFloorPlanSource(code: string, signal?: AbortSignal): Promise<FloorPlanSource> {
  return until(once(`floor-plan:${code}`, async () => {
    // The building is usually saved on the device already, by loadBuilding.
    const saved = check(z.object({ building: z.unknown() }).loose().nullable(), await readSaved(`building:${code}:${SAVED}`), `the saved copy of building ${code}`)
    const building = findBuilding(saved ? [saved.building] : await buildingListJson(), code)
    const campuses = check(z.array(z.object({ id: z.string() }).loose()), await campusListJson(), 'the campus list')
    const raw = campuses.find((c) => c.id === building.venueId)
    if (!raw) throw new MapDataError(`Building ${code}'s campus ${building.venueId} is not in the map data`)
    const campus = check(sourcePlanCampus, raw, `the floor plans of campus ${building.venueId}`)
    const style = campus.styles[0].folder
    return {
      levels: new Map(Object.entries(building.floors).map(([level, floor]) => [`${code}-${floor.name}`, level])),
      tile: (level, z, x, y) => campus.tilesUrl.replace('{style}', style).replace('{floor}', level).replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y)),
    }
  }), signal)
}

function ownLocations(rawLocations: unknown, code: string) {
  return check(locationList, rawLocations, 'the location list').filter((l) => l.properties.building === code)
}

/** Loads every University building and campus for the outdoor map, leaving out childcare centres. */
export function loadCampusMap(signal?: AbortSignal): Promise<CampusMapData> {
  return until(once('campus-map', async () => {
    const key = `campus-map:${SAVED}`
    const saved = check(z.object({ buildings: z.unknown(), campuses: z.unknown() }).nullable(), await readSaved(key), 'the saved copy of the campus map')
    if (saved) return toCampusMap(saved.buildings, saved.campuses)
    const [buildings, campuses] = await Promise.all([buildingListJson(), campusListJson()])
    const data = toCampusMap(buildings, campuses)
    void save(key, { buildings, campuses })
    return data
  }), signal)
}

/** Checks the source's building and campus lists and converts them for the outdoor map. */
export function toCampusMap(rawBuildings: unknown, rawCampuses: unknown): CampusMapData {
  const listed = check(z.array(sourceCampusBuilding), rawBuildings, 'the building list').filter((b) => !CHILDCARE.test(b.buildingInfo.name))
  const campuses = check(z.array(sourceCampus), rawCampuses, 'the campus list')
  return {
    buildings: listed.map((b) => ({
      id: b.administrativeId,
      code: b.administrativeId,
      name: buildingName(b.buildingInfo.name),
      shape: toShape(b.geometry),
      point: b.anchor.coordinates,
    })),
    // The source's own campus anchors can sit far from the buildings (Grafton's
    // is about 900 m from its nearest one), so each name goes at the median of
    // its buildings' positions, which stays among them. A campus with no
    // buildings to show gets no name.
    campuses: campuses.flatMap((c) => {
      const points = listed.filter((b) => b.venueId === c.id).map((b) => b.anchor.coordinates)
      return points.length === 0 ? [] : [{ name: c.venueInfo.name, point: [median(points.map((p) => p[0])), median(points.map((p) => p[1]))] }]
    }),
  }
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length / 2
  return Number.isInteger(mid) ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[Math.floor(mid)]
}

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url)
  if (!response.ok) throw new MapDataError(`Map data request failed: ${response.status} for ${url}`)
  return response.json()
}

/** Finds one building in the source's building list and checks it. */
export function findBuilding(buildings: unknown, code: string): z.infer<typeof sourceBuilding> {
  const list = check(buildingList, buildings, 'the building list')
  const raw = list.find((b) => b.administrativeId === code)
  if (!raw) throw new MapDataError(`Building ${code} is not in the map data`)
  const building = check(sourceBuilding, raw, `building ${code}`)
  if (CHILDCARE.test(building.buildingInfo.name)) throw new MapDataError(`Building ${code} is a childcare centre, which the map never shows`)
  return building
}

/** Checks the building's locations and converts everything to the shared types. */
export function toBuildingData(building: z.infer<typeof sourceBuilding>, rawLocations: unknown, code: string): BuildingData {
  const locations = check(z.array(sourceLocation), ownLocations(rawLocations, code), `the locations of building ${code}`)

  // A floor with any student accommodation is hidden whole, with its rooms,
  // for residents' privacy (#77).
  const hidden = new Set(locations.filter((l) => l.properties.type === ACCOMMODATION).map((l) => l.properties.floor))
  // The source puts a few floors away from their building, hundreds of metres off; they are left out too.
  for (const [index, floor] of Object.entries(building.floors)) if (!overlaps(toShape(floor.geometry), toShape(building.geometry))) hidden.add(index)
  const floorIndexes = Object.keys(building.floors).filter((i) => !hidden.has(i)).sort((a, b) => Number(a) - Number(b))
  if (floorIndexes.length === 0) throw new MapDataError(`Building ${code} has no floors the map can show`)
  // IDs are built from codes, not from the source's internal IDs, so they stay
  // the same however the source changes its records (#119).
  const floorId = (index: string) => `${code}-${building.floors[index].name}`
  const floors: Floor[] = floorIndexes.map((index, order) => ({
    id: floorId(index),
    buildingId: code,
    name: building.floors[index].name,
    order,
    shape: toShape(building.floors[index].geometry),
  }))
  // The entrance floor, or, if it is hidden, the nearest floor that can be shown.
  const entrance = String(building.defaultFloor)
  if (!building.floors[entrance]) throw new MapDataError(`Building ${code} has no entrance floor ${building.defaultFloor}`)
  const entranceIndex = hidden.has(entrance)
    ? floorIndexes.reduce((best, i) => (Math.abs(Number(i) - building.defaultFloor) < Math.abs(Number(best) - building.defaultFloor) ? i : best))
    : entrance

  // One room per code on each floor: the source splits some large rooms into
  // several shapes with the same code. Stairs and lifts keep one room per floor.
  // Points of interest (drinking fountains, building markers) are not rooms;
  // facilities come from the app's data.
  const parts = new Map<string, typeof locations>()
  for (const l of locations) {
    if (l.properties.locationType !== 'room') continue
    if (!building.floors[l.properties.floor]) throw new MapDataError(`Room ${l.id} in building ${code} is on unknown floor ${l.properties.floor}`)
    if (hidden.has(l.properties.floor)) continue
    const id = `${floorId(l.properties.floor)}/${l.properties.externalId ?? `source-${l.id}`}`
    parts.set(id, [...(parts.get(id) ?? []), l])
  }
  const rooms = [...parts].map(([id, [first, ...rest]]): Room => {
    const shapes = [first, ...rest].flatMap((p) => (p.geometry.type === 'Point' ? [] : toShape(p.geometry)))
    const { name, type, categories, status } = first.properties
    const source = { name, type, categories: Object.keys(categories) }
    const kind = roomKind(type)
    const place = classifyRoom(source, status)
    return {
      id,
      floorId: floorId(first.properties.floor),
      code: first.properties.externalId,
      // A generic source name says nothing; the subtype or kind does (#300, rule 5).
      name: isGenericName(name) ? (place ? placeSubtypeLabel(place.subtype) : roomKindLabels[kind]) : name,
      kind,
      place,
      source,
      toiletType: TOILET_TYPES[first.properties.type] ?? null,
      // Rooms with only a point show as markers (S1-AC04).
      shape: shapes.length > 0 ? shapes : null,
      point: first.properties.anchor.coordinates,
      details: [first, ...rest].map((p) => p.properties.description?.trim()).find(Boolean) ?? null,
    }
  })

  return {
    building: {
      id: code,
      code,
      name: buildingName(building.buildingInfo.name),
      shape: toShape(building.geometry),
      entranceFloorId: floorId(entranceIndex),
    },
    floors,
    rooms,
  }
}

/** Whether the boxes round two shapes overlap. */
function overlaps(a: Shape, b: Shape) {
  const range = (shape: Shape, axis: 0 | 1) => {
    const values = shape.flat(2).map((p) => p[axis])
    return [Math.min(...values), Math.max(...values)]
  }
  return ([0, 1] as const).every((axis) => {
    const [minA, maxA] = range(a, axis)
    const [minB, maxB] = range(b, axis)
    return minA <= maxB && minB <= maxA
  })
}

/** The source prefixes most names with the building number, as in 'B315 Kate Edger Information Commons'. */
function buildingName(name: string) {
  return name.replace(/^B\d\w*\s+/, '')
}

function check<T>(schema: z.ZodType<T>, data: unknown, what: string): T {
  const result = schema.safeParse(data)
  if (!result.success) throw new MapDataError(`Map data for ${what} is not valid:\n${z.prettifyError(result.error)}`)
  return result.data
}

function toShape(geometry: z.infer<typeof area>): Shape {
  return geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
}

// The source's location types, grouped into the kinds the map and cards use.
// Only designated study spaces are 'study'. Student hubs and libraries mix
// study with other uses, and disability services and parent spaces are never
// study spaces (#92), so they are services.
const TOILET_TYPES: Partial<Record<string, ToiletType>> = {
  Female: 'Female', Male: 'Male', Unisex: 'Unisex', Accessible: 'Accessible',
  'Gender Diverse': 'Gender Diverse', Shower: 'Shower', Squat: 'Squat',
}

const KINDS: Record<string, RoomKind> = {
  'Study spaces': 'study',
  'Teaching spaces': 'teaching', 'Lecture theatres': 'teaching',
  'Computer labs': 'lab', Laboratories: 'lab', 'Lab-Research': 'lab', 'Lab-Postgrad': 'lab',
  'Lab-Undergrad': 'lab', 'Lab-Music': 'lab', 'Lab-Media': 'lab',
  Female: 'toilet', Male: 'toilet', Unisex: 'toilet', Accessible: 'toilet', 'Gender Diverse': 'toilet', Shower: 'toilet', Squat: 'toilet',
  'Cafes and Restaurants': 'food', Kitchen: 'food', Groceries: 'food', Bars: 'food',
  'Health and counselling': 'service', 'Information Serv': 'service', Pharmacy: 'service', Post: 'service', Gyms: 'service',
  'Student hubs': 'service', Library: 'service',
  'Disability services': 'service', 'Parent Space': 'service', 'Accommodation Reception': 'service', Emergency: 'service',
  ATM: 'service', 'Bike Store': 'service', 'Student spaces': 'service',
  'Office Accommodation': 'office',
  Elevator: 'lift',
  Stairs: 'stairs',
}

function roomKind(type: string): RoomKind {
  return KINDS[type] ?? 'other'
}
