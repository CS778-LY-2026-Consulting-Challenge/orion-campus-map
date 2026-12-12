// The building as a miniature diorama, drawn with three.js inside the 3D
// view's MapLibre map (a custom layer). MapLibre keeps the camera, the
// gestures and the screen maths the labels, picking and room framing use;
// three.js draws everything you see: the island the building stands on, the
// floors with their furnished rooms, the trees, lamps and people around it,
// and the sky, light and weather.
//
// The shapes come from the building data (the outline, the floors, each
// room's shape and kind). The look comes from styles.ts: each building's
// style, chosen to match the real one, with its own colours or roof where it
// needs them. The ClockTower, the landmark, has its own model (clockTower.ts).
// Plan positions are metres in the building's frame (x east, y north); z is
// metres up, matching the heights the view animates.
import maplibregl from 'maplibre-gl'
import * as THREE from 'three'
import type { Frame, XY } from '../frame'
import { PALETTE, ROOM_PALETTE } from '../palette'
import { SLAB, STOREY, inPolygon, type RoomPlan, type Scene } from '../scene'
import type { FloorPose } from '../stack'
import { atmosphereGoal, lookOf, settled, stepAtmosphere, still, type Atmosphere, type Look, type TimeOfDay, type Weather } from './atmosphere'
import { ClockTower } from './clockTower'
import { buildFacade, cladding } from './facade'
import { drawStats } from './frames'
import { furnishRoom, type Part } from './furniture'
import { alongRoom, wallOutline, type FloorWalls, type Segment } from '../planWalls'
import { bands, colourOf, courseTexture, depthTwins, extrude, fade, flakeTexture, instanced, mergeAll, mesh, random, reflectionTexture, shapeOf, showTwins, std, tmp, toon, UNIT, type Twin } from './kit'
import { Island } from './island'
import { hipRoof, roofHeight } from './roof'
import { buildingBox, centreOf, groundOutline, islandBox, turn, turnAll, type IslandBox } from './layout'
import { sceneryFor, styleFor, TREE_TONES, type BuildingStyle, type Scenery } from './styles'

/** How far the island reaches past the building on every side, in metres. */
const TILE_TOP = SLAB + 0.08
const WALL_H = 1.8
const WALL_T = 0.18
/** Clouds and weather sit this high over the island. */
const SKY_TOP = 75

export type FloorView = { focus: number | null; inside: boolean; flat: boolean }

const DUSK_GLASS = new THREE.Color('#B3B0D2')
const NIGHT_GLASS = new THREE.Color('#7B7FA8')

/** Glass draws after the other see-through parts of a floor. */
const GLASS_LAST = 2

/**
 * The sky behind the island: a gradient down the screen and a soft glow
 * behind the island, like a lamp over a model on a table. Drawn first, over
 * the whole screen, whatever the camera does. A faint grain keeps the
 * gradient from banding and gives it the feel of printed paper.
 */
function backdrop() {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color() },
      uMid: { value: new THREE.Color() },
      uBottom: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uGlowAmount: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4( position.xy * 2.0, 0.999, 1.0 );
      }`,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uBottom;
      uniform vec3 uGlow;
      uniform float uGlowAmount;
      varying vec2 vUv;
      float grain( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
      void main() {
        float y = vUv.y;
        vec3 c = y > 0.5 ? mix( uMid, uTop, smoothstep( 0.5, 1.0, y ) ) : mix( uBottom, uMid, smoothstep( 0.0, 0.5, y ) );
        vec2 d = ( vUv - vec2( 0.5, 0.44 ) ) / vec2( 0.62, 0.56 );
        c = mix( c, uGlow, ( 1.0 - smoothstep( 0.0, 1.0, length( d ) ) ) * uGlowAmount );
        c += ( grain( gl_FragCoord.xy ) - 0.5 ) * 0.012;
        gl_FragColor = vec4( c, 1.0 );
        #include <colorspace_fragment>
      }`,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material)
  quad.frustumCulled = false
  quad.renderOrder = -1
  return quad
}

type FloorParts = {
  group: THREE.Group
  /** Slab, tiles, walls and furniture. */
  solid: THREE.MeshStandardMaterial[]
  /** Mullions and cladding: the outside of the building. */
  frame: THREE.Material[]
  glass: THREE.MeshStandardMaterial
  edge: THREE.MeshStandardMaterial
  tiles: THREE.BufferGeometry
  /** Depth-only copies that keep the floor looking solid while it fades. */
  twins: Twin[]
  /** Highlighted patches on the floor (see setPatches), and their material. */
  patch: THREE.MeshStandardMaterial
  patches: THREE.Mesh | null
  /** Walls, door sills and furniture, built again when the floor's plan walls arrive (setPlanWalls). */
  interior: THREE.Group
  interiorTwins: Twin[]
  interiorMats: InteriorMats
}

type InteriorMats = { wall: THREE.MeshStandardMaterial; wallTop: THREE.MeshStandardMaterial; box: THREE.MeshStandardMaterial; cyl: THREE.MeshStandardMaterial; leaf: THREE.MeshStandardMaterial }

/** A strip `width` metres wide along a segment, as one polygon. */
function strip([a, b]: Segment, width: number): XY[][] {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const nx = (-(b[1] - a[1]) / length) * (width / 2)
  const ny = ((b[0] - a[0]) / length) * (width / 2)
  return [[[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny], [a[0] + nx, a[1] + ny]]]
}

const midpoint = ([a, b]: Segment): XY => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]

/** How deep a door's sill reaches into the rooms either side, in metres. */
const SILL = 0.5

/** A highlighted area on one floor: a polygon (outer ring, then holes) in the building's plan. */
export type Patch = { f: number; polygon: XY[][] }

/** A walk drawn on floor `f`: its line in the building's plan, and the dashed stretches to and from spots off the paths. */
export type RouteDrawing = { f: number; line: XY[]; before: [XY, XY] | null; after: [XY, XY] | null }

/** How wide the drawn walk is, in metres. */
const ROUTE_W = 0.9
/** Drawn over everything on its floor, so walls never hide where the walk goes. */
const ROUTE_LAST = 10

/** A circle of radius `r` round a point, as a polygon. */
function disc([x, y]: XY, r: number, sides = 16): XY[][] {
  const ring = Array.from({ length: sides + 1 }, (_, i): XY => [x + r * Math.cos((2 * Math.PI * i) / sides), y + r * Math.sin((2 * Math.PI * i) / sides)])
  return [ring]
}

/** Dashes `width` wide along a segment: `dash` metres on, as much off. */
function dashes([a, b]: Segment, width: number, dash: number): XY[][][] {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  const along = (t: number): XY => [a[0] + ((b[0] - a[0]) * t) / length, a[1] + ((b[1] - a[1]) * t) / length]
  const out: XY[][][] = []
  for (let t = 0; t < length; t += 2 * dash) out.push(strip([along(t), along(Math.min(length, t + dash))], width))
  return out
}


// ------------------------------------------------------------ the diorama

type Options = { scene: Scene; frame: Frame; count: number; name: string; code: string }

export class Diorama {
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.Camera()
  private renderer: THREE.WebGLRenderer | null = null
  private map: maplibregl.Map | null = null
  private readonly model = new THREE.Matrix4()
  private readonly rooms: Map<string, RoomPlan>
  private readonly floors: FloorParts[] = []
  private readonly ranges = new Map<string, { f: number; start: number; count: number }>()
  private readonly roof = new THREE.Group()
  private readonly roofMats: THREE.Material[] = []
  private readonly island: Island
  private readonly style: BuildingStyle
  /** The ClockTower's own walls and roofs; every other building follows its style's. */
  private readonly clockTower: ClockTower | null
  private readonly scenery: Scenery
  private readonly sky = new THREE.Group()
  private readonly backdrop = backdrop()
  private readonly sun = new THREE.DirectionalLight('#ffffff', 3)
  private readonly hemi = new THREE.HemisphereLight('#ffffff', '#b8c4a8', 1)
  /** Light for the inside of a floor, so a floor in view is bright and readable, day or night. */
  private readonly fill = new THREE.AmbientLight('#FFF3E0', 0)
  private readonly roofMat = std('#DCD8D1', { roughness: 0.9 })
  /** A pitched roof's tiles or sheets. */
  private readonly slopeMat = std('#DCD8D1', { roughness: 0.9, side: THREE.DoubleSide, map: courseTexture() })
  private readonly cloudMat = std('#FFFFFF', { roughness: 1, transparent: true, opacity: 0.96 })
  private roofTwins: Twin[] = []
  /** The floor last in focus, kept while the floors close up so its look can blend away. */
  private lastFocus: number | null = null
  private readonly edgeWhole = new THREE.Color('#E6DFD2')
  private readonly rain: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>
  private readonly snow: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>
  private readonly clouds: THREE.Mesh[] = []
  /** The island in the building's own direction. */
  private readonly isle: IslandBox
  /** A box round the turned island, square to north, for the sun, the clouds and the weather. */
  private readonly box: { cx: number; cy: number; hx: number; hy: number }
  private atmosphere: Atmosphere = atmosphereGoal('day', 'clear')
  private speed: Atmosphere = still()
  private goal: Atmosphere = atmosphereGoal('day', 'clear')
  /** How far into dusk each floor's lights come on: some floors light up early, others only at night. */
  private readonly lightsOn: number[]
  private look: Look = lookOf(this.atmosphere)
  private poses: FloorPose[]
  private hover: string | null = null
  private matched = new Set<string>()
  private filtering = false
  private selection: { f: number; group: THREE.Group; mats: THREE.MeshStandardMaterial[] } | null = null
  /** The walk drawn on a floor (setRoute). */
  private route: { f: number; group: THREE.Group; mats: THREE.MeshBasicMaterial[] } | null = null
  private selected: string | null = null
  /** Each floor's walls read from its floor plan, once they arrive (setPlanWalls). */
  private readonly planWalls = new Map<number, FloorWalls>()
  private last = performance.now()
  private time = 0
  /** How far the island has faded for the view inside a floor, eased in tick(). */
  private insideFade = 0
  private insideGoal = 0
  /** How high the island stands. */
  private foot = 0

  private readonly options: Options

  constructor(options: Options) {
    this.options = options
    const { scene: plan, count } = options
    this.rooms = new Map(plan.rooms.map((r) => [r.id, r]))
    this.poses = Array.from({ length: count }, () => ({ o: 0, a: 1 }))
    const ground = groundOutline(plan)
    const isle = islandBox(buildingBox(ground))
    this.isle = isle
    const [cx, cy] = centreOf(isle)
    const cos = Math.abs(Math.cos(isle.angle))
    const sin = Math.abs(Math.sin(isle.angle))
    this.box = { cx, cy, hx: isle.hx * cos + isle.hy * sin, hy: isle.hx * sin + isle.hy * cos }
    this.style = styleFor(options.code)
    this.clockTower = this.style.roof === 'clocktower' ? new ClockTower(plan.outlines, isle.angle, this.style) : null
    this.scenery = sceneryFor(options.code)
    this.island = new Island({ box: isle, footprint: ground, storeys: count - plan.ground, scenery: this.scenery, accent: this.style.accent, name: options.name, code: options.code })

    this.scene.background = new THREE.Color()
    this.scene.add(this.backdrop, this.hemi, this.fill, this.sun, this.sun.target, this.island.group, this.island.lamps, this.roof, this.sky)
    this.sun.castShadow = true
    // Crisp shadows on a large screen; a phone keeps a smaller map.
    const short = Math.min(window.innerWidth, window.innerHeight)
    const size = short < 700 ? 1024 : short < 900 ? 2048 : 4096
    this.sun.shadow.mapSize.set(size, size)
    this.sun.shadow.radius = 2.5
    const lights = random(`${options.name}-lights`)
    this.lightsOn = Array.from({ length: count }, () => 0.1 + lights() * 0.9)
    const reach = Math.max(this.box.hx, this.box.hy) + 12
    Object.assign(this.sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 600 })
    this.sun.shadow.bias = -0.0004
    this.sun.shadow.normalBias = 0.04

    for (let f = 0; f < count; f++) this.floors.push(this.buildFloor(f))
    this.buildRoof()
    this.buildSky()
    this.rain = this.buildRain()
    this.snow = this.buildSnow()
    this.applyLook()
  }

  // ---------------------------------------------------------- building

  private buildFloor(f: number): FloorParts {
    const { scene: plan } = this.options
    const outline = plan.outlines[f]
    const group = new THREE.Group()
    const slab = std('#F4F0E8', { roughness: 0.8 })
    const edge = std('#E6DFD2', { roughness: 0.7 })
    const tileMat = std('#FFFFFF', { vertexColors: true, roughness: 0.92 })
    const wall = std(PALETTE.wall, { roughness: 0.9 })
    const wallTop = std(PALETTE.wallTop, { roughness: 0.8 })
    const furnitureBox = std('#FFFFFF', { roughness: 0.75 })
    const furnitureCyl = std('#FFFFFF', { roughness: 0.6 })
    const furnitureLeaf = std('#FFFFFF', { roughness: 0.95, flatShading: true })

    group.add(mesh(extrude(outline, SLAB, 0, 0.05), slab))
    group.add(mesh(extrude(outline.flatMap((poly) => bands(poly, 0.38)), SLAB + 0.06, -0.03), edge))

    // Room floors: one mesh per floor with a colour per room, recoloured for hover, filter and selection.
    const rooms = plan.rooms.filter((r) => r.f === f)
    const tileGeos: THREE.BufferGeometry[] = []
    let vertex = 0
    for (const room of rooms) {
      const geo = new THREE.ShapeGeometry(room.polygons.map(shapeOf), 2)
      geo.translate(0, 0, TILE_TOP)
      const n = geo.getAttribute('position').count
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
      this.ranges.set(room.id, { f, start: vertex, count: n })
      vertex += n
      tileGeos.push(geo)
    }
    const tiles = tileGeos.length ? mergeAll(tileGeos) : new THREE.BufferGeometry()
    if (tileGeos.length) group.add(mesh(tiles, tileMat, false))

    // The outside, in the building's style.
    const { glass, frame } = this.clockTower?.facade(group, f) ?? buildFacade(group, outline, this.style, f === this.options.count - 1, f === plan.ground)
    // Glass draws after everything else that can be see-through, as it does over the solid
    // building; otherwise a fading floor's walls draw over it and the facade changes colour
    // the moment the floor turns solid.
    group.traverse((o) => { if ((o as THREE.Mesh).material === glass) o.renderOrder = GLASS_LAST })
    const frameMats = [...frame]
    // A lid over the floor, so a lower wing has a roof where the floor above does not cover it.
    // It shares the roof's material, so it goes when the roof does and the floors open.
    if (f < this.options.count - 1 && !this.clockTower?.cover(group, f, this.roofMat, this.slopeMat)) {
      group.add(mesh(extrude(outline, 0.28, STOREY - 0.3, 0.05), this.roofMat))
      // A basement wider than the floor above stays flat: no sloped roof underground.
      if (f >= plan.ground) this.addPitch(group, outline, STOREY - 0.02, plan.outlines[f + 1])
    }

    this.scene.add(group)
    // Highlighted patches lie just above the room tiles (see setPatches); they fade with the floor.
    const patch = std(PALETTE.match, { roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    const solid = [slab, tileMat, wall, wallTop, furnitureBox, furnitureCyl, furnitureLeaf, patch]
    const fading = new Set<THREE.Material>([...solid, ...frameMats, edge, this.roofMat, this.slopeMat, ...(this.clockTower ? [this.clockTower.stone] : [])])
    const twins = depthTwins(group, (m) => fading.has(m))
    // The interior gets its own twins, so it can be built again on its own.
    const interiorMats = { wall, wallTop, box: furnitureBox, cyl: furnitureCyl, leaf: furnitureLeaf }
    const interior = this.buildInterior(rooms, interiorMats, null)
    group.add(interior)
    const interiorTwins = depthTwins(interior, (m) => fading.has(m))
    const parts2: FloorParts = { group, solid, frame: frameMats, glass, edge, tiles, twins, patch, patches: null, interior, interiorTwins, interiorMats }
    this.recolourFloor(f, parts2)
    return parts2
  }

  /**
   * A floor's walls and furniture. With the floor's plan walls, walls stand where the University's
   * floor plan draws them, and each doorway has a sill and is kept clear of furniture; without them,
   * a low wall goes round every room.
   */
  private buildInterior(rooms: RoomPlan[], mats: InteriorMats, plan: FloorWalls | null) {
    const group = new THREE.Group()
    // Low white walls with a darker top edge, so the plan reads from above. Thick walls, ducts
    // and shafts the data lists as rooms stand solid, as the plan fills them.
    const walls = plan ? [...plan.walls.map((w) => [wallOutline(w, WALL_T / 2)]), ...plan.solid.flat()] : rooms.flatMap((r) => r.polygons.flatMap((poly) => bands(poly, WALL_T)))
    if (walls.length) {
      group.add(mesh(extrude(walls, WALL_H - 0.06, SLAB), mats.wall))
      group.add(mesh(extrude(walls, 0.06, SLAB + WALL_H - 0.06), mats.wallTop, false))
    }
    // A sill across each doorway, in the walls' top colour, so a door reads from above.
    if (plan?.doors.length) group.add(mesh(extrude(plan.doors.map((d) => strip(d, SILL)), 0.02, TILE_TOP), mats.wallTop, false))
    // Furniture by room kind.
    const doors = plan?.doors.map(midpoint) ?? []
    const parts = rooms.filter((room) => !plan?.solid.includes(room.polygons)).flatMap((room) => furnishRoom(room, doors))
    for (const [shape, mat] of [['box', mats.box], ['cyl', mats.cyl], ['leaf', mats.leaf]] as const) {
      const m = instanced(parts, shape, mat, TILE_TOP)
      if (m) group.add(m)
    }
    return group
  }

  /** Stands floor `f`'s walls where its floor plan draws them (usePlanWalls), with its doorways. */
  setPlanWalls(f: number, plan: FloorWalls) {
    const parts = this.floors[f]
    this.planWalls.set(f, plan)
    parts.group.remove(parts.interior)
    parts.interior.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.geometry && !Object.values(UNIT).includes(m.geometry as never)) m.geometry.dispose()
      // Furniture's instance buffers belong to the mesh, not its shared geometry.
      if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose()
    })
    const rooms = this.options.scene.rooms.filter((r) => r.f === f)
    parts.interior = this.buildInterior(rooms, parts.interiorMats, plan)
    parts.group.add(parts.interior)
    const fading = new Set<THREE.Material>(parts.solid)
    parts.interiorTwins = depthTwins(parts.interior, (m) => fading.has(m))
    showTwins(parts.interiorTwins)
    if (this.selection?.f === f) this.setSelected(this.selected)
    this.repaint()
  }

  /** A pitched roof over an outline, if the style has one, leaving out what the floor `above` stands on. */
  private addPitch(group: THREE.Group, outline: XY[][][], z: number, above?: XY[][][]) {
    if (typeof this.style.roof === 'string') return
    const geo = hipRoof(outline, this.style.roof, this.isle.angle, above)
    if (!geo) return
    geo.translate(0, 0, z)
    group.add(mesh(geo, this.slopeMat))
  }

  private buildRoof() {
    if (this.clockTower) this.clockTower.crown(this.roof, this.slopeMat)
    else this.buildRoofTop()
    this.roofMats.push(this.roofMat, this.slopeMat)
    this.roof.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined
      if (m && !this.roofMats.includes(m)) this.roofMats.push(m)
    })
    const mats = new Set<THREE.Material>(this.roofMats)
    this.roofTwins = depthTwins(this.roof, (m) => mats.has(m))
  }

  /** The top floor's roof, in the building's style: a pitched one, or a flat one with what stands on it. */
  private buildRoofTop() {
    const { scene: plan, count, name } = this.options
    const style = this.style
    const outline = plan.outlines[count - 1]
    // The fittings are set out in the building's own direction, so they line up with the roof's edges.
    const angle = this.isle.angle
    const fittings = new THREE.Group()
    fittings.rotation.z = angle
    this.roof.add(fittings)
    const square = turnAll(outline, -angle).flatMap(([ring]) => ring)
    const b = {
      minX: Math.min(...square.map((p) => p[0])), maxX: Math.max(...square.map((p) => p[0])),
      minY: Math.min(...square.map((p) => p[1])), maxY: Math.max(...square.map((p) => p[1])),
    }
    const rnd = random(`${name}-roof`)
    const unit = std('#AAB0B7', { roughness: 0.55, metalness: 0.25 })
    const panel = std('#2C3F5E', { roughness: 0.3, metalness: 0.5 })
    // Plants are cel-shaded, as on the island.
    const leaf = toon('#FFFFFF')
    const bark = toon('#FFFFFF')
    const brick = std('#8E5B48', { roughness: 0.9 })
    this.roof.add(mesh(extrude(outline, 0.4, 0, 0.06), this.roofMat))
    const fits = (x: number, y: number, hw: number, hh: number) =>
      ([[x - hw, y - hh], [x + hw, y - hh], [x + hw, y + hh], [x - hw, y + hh]] as XY[]).every((c) => outline.some((poly) => inPolygon(turn(c, angle), poly)))
    const units: Part[] = []
    const panels: Part[] = []
    const greens: Part[] = []
    const chimneys: Part[] = []
    if (typeof style.roof === 'object') {
      this.addPitch(this.roof, outline, 0.36)
      if (style.id === 'heritage') {
        // Chimneys, standing on the slope.
        const pitch = style.roof
        for (let x = b.minX + 6; x < b.maxX - 5; x += 9) {
          for (let y = b.minY + 6; y < b.maxY - 5; y += 9) {
            if (!fits(x, y, 3, 3) || rnd() >= 0.3) continue
            const z = 0.36 + roofHeight(turn([x, y], angle), outline, pitch)
            chimneys.push({ shape: 'box', x, y, z: z + 0.3, sx: 1.2, sy: 1.6, sz: 2.4, rot: 0, colour: '#FFFFFF' }, { shape: 'box', x, y, z: z + 1.55, sx: 1.45, sy: 1.85, sz: 0.2, rot: 0, colour: '#FFFFFF' })
          }
        }
      }
    } else {
      this.roof.add(mesh(extrude(outline.flatMap((poly) => bands([poly[0]], 0.5)), 1.1, 0.3, 0.05), cladding(style)(style.wall)))
      // A coping on the parapet, a little wider and lighter, so the roofline reads as a crisp edge.
      this.roof.add(mesh(extrude(outline.flatMap((poly) => bands([poly[0]], 0.78)), 0.14, 1.4, 0.03), cladding(style)(`#${new THREE.Color(style.wall).offsetHSL(0, -0.05, 0.07).getHexString()}`)))
      for (let x = b.minX + 6; x < b.maxX - 5; x += 7) {
        for (let y = b.minY + 6; y < b.maxY - 5; y += 6) {
          if (!fits(x, y, 3, 2.5)) continue
          const r = rnd()
          if (r < 0.22) units.push({ shape: 'box', x, y, z: 1.25, sx: 3.6, sy: 2.6, sz: 1.7, rot: 0, colour: '#FFFFFF' })
          else if (r < 0.6) for (const dy of [-1.4, 0, 1.4]) panels.push({ shape: 'box', x, y: y + dy, z: 1.1, sx: 5, sy: 1.1, sz: 0.08, rot: 0, colour: '#FFFFFF' })
          else if (r < 0.8) greens.push({ shape: 'leaf', x, y, z: 1.2, sx: 2.2, sy: 2.2, sz: 1.6, rot: 0, colour: '#6FA65C' }, { shape: 'leaf', x: x + 1, y: y + 0.6, z: 1.3, sx: 1.6, sy: 1.6, sz: 1.3, rot: 0, colour: this.scenery.flowers[0] })
        }
      }
    }
    const meshes = [instanced(units, 'box', unit), instanced(panels, 'box', panel, 0, -0.35), instanced(greens, 'leaf', leaf), instanced(greens, 'cyl', bark), instanced(chimneys, 'box', brick)]
    for (const m of meshes) if (m) fittings.add(m)
  }

  private buildSky() {
    const rnd = random(`${this.options.name}-sky`)
    const { cx, cy, hx, hy } = this.box
    for (let k = 0; k < 6; k++) {
      // A cloud's puffs are merged into one mesh, so each cloud is one draw call.
      const puffs = 4 + Math.floor(rnd() * 3)
      const geos: THREE.BufferGeometry[] = []
      for (let i = 0; i < puffs; i++) {
        const r = 4 + rnd() * 4
        geos.push(UNIT.leaf.clone().scale(r * 2, r * 1.6, r * 1.3).translate((i - puffs / 2) * 5 + rnd() * 2, (rnd() - 0.5) * 4, rnd() * 3))
      }
      const cloud = new THREE.Mesh(mergeAll(geos), this.cloudMat)
      cloud.position.set(cx + (rnd() - 0.5) * (hx * 3.2), cy + (rnd() - 0.2) * (hy * 3), SKY_TOP + rnd() * 25)
      cloud.userData.speed = 0.6 + rnd() * 0.8
      this.clouds.push(cloud)
      this.sky.add(cloud)
    }
  }

  private buildRain() {
    const n = 2400
    const { cx, cy, hx, hy } = this.box
    const pos = new Float32Array(n * 6)
    const rnd = random('rain')
    for (let i = 0; i < n; i++) {
      const x = cx + (rnd() * 2 - 1) * (hx + 20)
      const y = cy + (rnd() * 2 - 1) * (hy + 20)
      const z = rnd() * SKY_TOP
      pos.set([x, y, z, x + 0.15, y + 0.1, z + 1.6], i * 6)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#A9BCCE', transparent: true, opacity: 0, depthWrite: false }))
    rain.frustumCulled = false
    this.sky.add(rain)
    return rain
  }

  private buildSnow() {
    const n = 3200
    const { cx, cy, hx, hy } = this.box
    const pos = new Float32Array(n * 3)
    const rnd = random('snow')
    for (let i = 0; i < n; i++) pos.set([cx + (rnd() * 2 - 1) * (hx + 20), cy + (rnd() * 2 - 1) * (hy + 20), rnd() * SKY_TOP], i * 3)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const snow = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#FFFFFF', size: 7, sizeAttenuation: false, map: flakeTexture(), transparent: true, opacity: 0, depthWrite: false }))
    snow.frustumCulled = false
    this.sky.add(snow)
    return snow
  }

  // ---------------------------------------------------------- state from the view

  /**
   * Where each floor is and how see-through, from the view's floor animation.
   * `roof` eases from 1 with the floors together to 0 with them apart, and the
   * outside of each floor (its glass, frames and edge) blends between its two
   * looks by the same amount, so opening and closing never jump.
   */
  setFloors(poses: FloorPose[], roof: number, view: FloorView) {
    this.poses = poses
    const { focus, inside } = view
    this.insideGoal = inside ? 1 : 0
    // While the floors close up, the floor that was in focus keeps its look until it blends away.
    if (focus !== null) this.lastFocus = focus
    else if (roof >= 0.999) this.lastFocus = null
    const shown = focus ?? this.lastFocus
    const together = (apart: number, whole: number) => apart + (whole - apart) * roof
    this.floors.forEach((parts, f) => {
      const { o } = poses[f]
      // With the floors together, the basements are under the ground.
      const a = f < this.options.scene.ground ? poses[f].a * (1 - roof) : poses[f].a
      parts.group.position.z = o
      parts.group.visible = a > 0.01
      const on = f === shown
      const above = inside && focus !== null && f > focus
      const solid = above ? a * 0.4 : a
      for (const m of parts.solid) fade(m, solid)
      // Apart, the frames stay faint, even on the floor in focus, so its edge is not ringed with dark mullions.
      const frameApart = above || (on && inside) ? 0 : on ? a * 0.22 : a * 0.35
      for (const m of parts.frame) fade(m, together(frameApart, a))
      // Inside a floor a glass wall stays as a hint; windows in a solid wall would hang in the air.
      const glassApart = above ? 0 : on ? (inside ? (this.style.id === 'glass' ? 0.05 : 0) : 0.14) : a * 0.3
      const glass = together(glassApart, this.style.glassOpacity * a)
      parts.glass.opacity = glass
      parts.glass.visible = glass > 0.005
      parts.edge.color.set(on ? PALETTE.edgeCurrent : PALETTE.edgeOther).lerp(this.edgeWhole, roof)
      fade(parts.edge, together(on ? a : inside ? a : Math.min(0.3, a * 2), a))
      if (this.selection?.f === f) for (const m of this.selection.mats) fade(m, solid)
      if (this.route?.f === f) this.route.group.visible = a > 0.5
    })
    const top = poses[poses.length - 1]
    this.roof.position.z = top.o + STOREY
    for (const m of this.roofMats) fade(m, roof)
    this.roof.visible = roof > 0.01
    for (const parts of this.floors) {
      showTwins(parts.twins)
      showTwins(parts.interiorTwins)
    }
    showTwins(this.roofTwins)
    // The island lies at the ground floor's foot, and drops below the basements as the floors part;
    // inside a floor it fades away so the floor is clear.
    this.foot = together(poses[0].o, poses[this.options.scene.ground].o)
    for (const part of [this.island.group, this.island.lamps, this.sky]) part.position.z = this.foot
    this.repaint()
  }

  setHover(id: string | null) {
    if (id === this.hover) return
    const before = this.hover
    this.hover = id
    for (const r of [before, id]) if (r) this.recolourRoom(r)
    this.repaint()
  }

  /**
   * Mark areas on the floors in the match colour, above the room tiles: where
   * a highlighted facility stands in a room with no known shape, and the rooms
   * that match the filter. Replaces the patches shown before.
   */
  setPatches(patches: Patch[]) {
    this.floors.forEach((parts, f) => {
      if (parts.patches) {
        parts.group.remove(parts.patches)
        parts.patches.geometry.dispose()
        parts.patches = null
      }
      const mine = patches.filter((p) => p.f === f)
      if (!mine.length) return
      const geo = mergeAll(mine.map((p) => new THREE.ShapeGeometry(shapeOf(p.polygon), 2).translate(0, 0, TILE_TOP + 0.04)))
      parts.patches = mesh(geo, parts.patch, false)
      parts.group.add(parts.patches)
    })
    this.repaint()
  }

  setMatched(ids: Set<string>, filtering: boolean) {
    this.matched = ids
    this.filtering = filtering
    this.floors.forEach((parts, f) => this.recolourFloor(f, parts))
    this.repaint()
  }

  /** The selected room stands out: its floor lifts and its walls turn the selection colour. */
  setSelected(id: string | null) {
    if (this.selection) {
      this.floors[this.selection.f].group.remove(this.selection.group)
      this.selection.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
      for (const m of this.selection.mats) m.dispose()
      this.selection = null
    }
    this.selected = id
    const room = id === null ? undefined : this.rooms.get(id)
    if (room) {
      const tile = std(PALETTE.selected, { roughness: 0.7 })
      const wall = std(PALETTE.selectedWall, { roughness: 0.6 })
      const group = new THREE.Group()
      group.add(mesh(extrude(room.polygons, 0.3, TILE_TOP - 0.02), tile, false))
      // Its walls, and with the floor plan's walls, its doorways' sills, on the raised floor.
      const plan = this.planWalls.get(room.f)
      const walls = plan ? plan.walls.flatMap((w) => alongRoom(w, room.polygons)).map((w) => [wallOutline(w, WALL_T / 2, 0.02)]) : room.polygons.flatMap((poly) => bands(poly, WALL_T + 0.04))
      if (walls.length) group.add(mesh(extrude(walls, WALL_H + 0.06, SLAB), wall))
      const sills = plan ? plan.doors.flatMap((d) => alongRoom({ line: d, across: [0, 0] }, room.polygons)).map((d) => strip(d.line, SILL)) : []
      if (sills.length) group.add(mesh(extrude(sills, 0.03, TILE_TOP + 0.28), wall, false))
      this.floors[room.f].group.add(group)
      this.selection = { f: room.f, group, mats: [tile, wall] }
      for (const m of this.selection.mats) fade(m, this.poses[room.f]?.a ?? 1)
    }
    this.repaint()
  }

  /**
   * Draw a walk on its floor (an indoor route): a band along the line, dashed stretches to and from
   * spots off the paths, a dark dot where it starts and a green one where it ends. It is drawn over the
   * floor's walls and furniture. Replaces the walk drawn before; null clears it.
   */
  setRoute(route: RouteDrawing | null) {
    if (this.route) {
      this.floors[this.route.f].group.remove(this.route.group)
      this.route.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
      for (const m of this.route.mats) m.dispose()
      this.route = null
    }
    if (route && route.line.length) {
      const z = TILE_TOP + 0.36
      const flat = (polys: XY[][][], height: number) => mergeAll(polys.map((poly) => new THREE.ShapeGeometry(shapeOf(poly), 2).translate(0, 0, z + height)))
      const basic = (colour: string) => new THREE.MeshBasicMaterial({ color: colour, depthTest: false, depthWrite: false, transparent: true })
      const [band, approach, white, start, end] = [basic(PALETTE.route), basic(PALETTE.routeApproach), basic('#ffffff'), basic(PALETTE.routeStart), basic(PALETTE.route)]
      const group = new THREE.Group()
      const line = route.line
      const first = route.before?.[0] ?? line[0]
      const last = route.after?.[1] ?? line[line.length - 1]
      const segments = line.slice(1).map((p, i): Segment => [line[i], p])
      const parts: [XY[][][], THREE.MeshBasicMaterial, number][] = [
        // The band, with round joints so its corners have no gaps.
        [[...segments.map((s) => strip(s, ROUTE_W)), ...line.map((p) => disc(p, ROUTE_W / 2, 10))], band, 0],
        [[route.before, route.after].flatMap((stretch) => (stretch ? dashes(stretch, ROUTE_W * 0.5, 0.6) : [])), approach, 0],
        [[disc(first, 1), disc(last, 1)], white, 0.01],
        [[disc(first, 0.7)], start, 0.02],
        [[disc(last, 0.7)], end, 0.02],
      ]
      parts.forEach(([polys, mat, height], order) => {
        if (!polys.length) return
        const m = mesh(flat(polys, height), mat, false)
        m.renderOrder = ROUTE_LAST + order
        group.add(m)
      })
      this.floors[route.f].group.add(group)
      group.visible = (this.poses[route.f]?.a ?? 1) > 0.5
      this.route = { f: route.f, group, mats: [band, approach, white, start, end] }
    }
    this.repaint()
  }

  private readonly ray = new THREE.Raycaster()
  private readonly near = new THREE.Vector3()

  /** Aim the ray through a point on the screen, in CSS pixels from the map's top left. */
  private aim(x: number, y: number) {
    const canvas = this.map?.getCanvas()
    if (!canvas) return false
    const ndc = [(x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2]
    this.near.set(ndc[0], ndc[1], 0.5).applyMatrix4(this.camera.projectionMatrixInverse).applyMatrix4(this.camera.matrixWorld)
    this.ray.ray.set(this.eye, this.near.sub(this.eye).normalize())
    return true
  }

  /**
   * The point on a tree's crown under a point on the screen: where in the
   * building's plan, how high (metres, as the camera's heights are), and how
   * far from the camera, to tell a tree in front of the building from one behind it.
   */
  treePointAt(x: number, y: number): { plan: XY; alt: number; distance: number } | null {
    const hit = this.aim(x, y) ? this.island.treeAt(this.ray.ray) : null
    if (!hit) return null
    const p = this.island.group.localToWorld(hit.point.clone())
    return { plan: [p.x, p.y], alt: p.z, distance: p.distanceTo(this.eye) }
  }

  /** How far a point (in the building's plan, `alt` metres up) is from the camera. */
  distanceFromEye([x, y]: XY, alt: number) {
    return Math.hypot(x - this.eye.x, y - this.eye.y, alt - this.eye.z)
  }

  /** A tap on a tree shakes it, and a flowering tree lets a flurry of blossom go. Returns whether a tree was hit. */
  shakeTreeAt(x: number, y: number) {
    const hit = this.aim(x, y) ? this.island.treeAt(this.ray.ray) : null
    if (hit) this.island.shakeTree(hit)
    return hit !== null
  }

  setAtmosphere(time: TimeOfDay, weather: Weather) {
    this.goal = atmosphereGoal(time, weather)
    this.repaint()
  }

  private tileColour(room: RoomPlan) {
    if (this.matched.has(room.id)) return PALETTE.match
    if (room.id === this.hover) return PALETTE.hover
    if (this.filtering) return PALETTE.dimmed
    return ROOM_PALETTE[room.kind]
  }

  private recolourRoom(id: string) {
    const range = this.ranges.get(id)
    const room = this.rooms.get(id)
    if (!range || !room) return
    const attr = this.floors[range.f].tiles.getAttribute('color') as THREE.BufferAttribute
    tmp.c.set(this.tileColour(room))
    for (let i = range.start; i < range.start + range.count; i++) attr.setXYZ(i, tmp.c.r, tmp.c.g, tmp.c.b)
    attr.needsUpdate = true
  }

  private recolourFloor(f: number, parts: FloorParts) {
    const attr = parts.tiles.getAttribute('color') as THREE.BufferAttribute | undefined
    if (!attr) return
    for (const [id, range] of this.ranges) {
      if (range.f !== f) continue
      tmp.c.set(this.tileColour(this.rooms.get(id)!))
      for (let i = range.start; i < range.start + range.count; i++) attr.setXYZ(i, tmp.c.r, tmp.c.g, tmp.c.b)
    }
    attr.needsUpdate = true
  }

  // ---------------------------------------------------------- time and weather

  private applyLook() {
    const look = this.look
    colourOf(look.skyBottom, this.scene.background as THREE.Color)
    const sky = this.backdrop.material.uniforms
    colourOf(look.skyTop, sky.uTop.value)
    colourOf(look.skyMid, sky.uMid.value)
    colourOf(look.skyBottom, sky.uBottom.value)
    colourOf(look.glowColour, sky.uGlow.value)
    sky.uGlowAmount.value = look.glowAmount
    if (this.renderer) this.renderer.toneMappingExposure = look.exposure
    colourOf(look.sunColour, this.sun.color)
    this.sun.intensity = look.sun
    colourOf(look.hemiSky, this.hemi.color)
    colourOf(look.hemiGround, this.hemi.groundColor)
    this.hemi.intensity = look.hemi
    this.scene.environmentIntensity = 0.85 - 0.75 * this.atmosphere.night
    this.island.applyLook(look, this.atmosphere)
    // The roof takes the snow; snow catches what light there is, so it stays pale blue at night.
    for (const [m, colour] of [[this.roofMat, this.style.deck ?? this.style.roofColour], [this.slopeMat, this.style.roofColour]] as const) {
      m.color.set(colour).lerp(new THREE.Color('#F2F5F8'), look.frost)
      m.emissive.set('#9FB2D9')
      m.emissiveIntensity = look.frost * (0.12 + 0.3 * this.atmosphere.night)
      m.roughness = 0.9 - 0.5 * look.wet
    }
    // Glass is blue-grey by day, lilac at dusk and dim at night, when it reflects less and the
    // rooms behind it show. Lit windows, and rooms that glow warm: floor by floor as dusk falls,
    // so the lights come on one by one.
    const { dusk, night } = this.atmosphere
    const tint = new THREE.Color(this.style.glass).lerp(DUSK_GLASS, 0.35 * dusk).lerp(NIGHT_GLASS, 0.5 * night)
    // Daylight off the ground and the buildings around lifts solid walls in the shade, so white stone stays white.
    // The ClockTower, the landmark, is floodlit a little at night.
    const lift = (m: THREE.MeshStandardMaterial) => {
      m.emissive.copy(m.color)
      m.emissiveIntensity = (this.clockTower ? 0.3 : 0.24) * (1 - 0.5 * dusk) * (1 - night) + (this.clockTower ? 0.06 * night : 0)
    }
    if (this.clockTower) {
      lift(this.clockTower.stone)
      this.clockTower.light(look.windows, night)
    }
    this.floors.forEach((parts, f) => {
      parts.glass.color.copy(tint)
      parts.glass.envMapIntensity = 1.4 - 0.3 * dusk - 0.9 * night
      const lit = Math.min(1, Math.max(0, (look.windows * 1.3 - this.lightsOn[f]) / 0.25))
      parts.glass.emissiveIntensity = lit * 1.25
      if (this.style.id !== 'glass') for (const m of parts.frame) if (m instanceof THREE.MeshStandardMaterial) lift(m)
      for (const m of parts.solid) {
        m.emissive.set('#FFE2B5')
        m.emissiveIntensity = lit * 0.14
      }
    })
    this.updateFill()
    colourOf(look.cloudColour, this.cloudMat.color)
    // At night clouds are thin shadows against the sky, not heavy blobs.
    this.cloudMat.opacity = 0.96 - 0.45 * this.atmosphere.night
    this.rain.material.opacity = this.atmosphere.rain * 0.75
    this.rain.material.color.set(this.atmosphere.night > 0.5 ? '#8293AD' : '#7E92A8')
    // Clouds soften the shadows.
    this.sun.shadow.intensity = 1 - 0.65 * this.atmosphere.cloud
    this.rain.visible = this.atmosphere.rain > 0.01
    this.snow.material.opacity = this.atmosphere.snow
    this.snow.visible = this.atmosphere.snow > 0.01
  }

  /** Brighter inside a floor, and brighter still at night, when the rooms' lights are on. */
  private updateFill() {
    this.fill.intensity = this.insideFade * (0.55 + 0.75 * this.atmosphere.night)
  }

  private tick(dt: number) {
    this.time += dt
    if (this.insideFade !== this.insideGoal) {
      const next = this.insideFade + Math.sign(this.insideGoal - this.insideFade) * dt * 2.5
      this.insideFade = Math.min(1, Math.max(0, next))
      if ((this.insideGoal - this.insideFade) * (this.insideGoal - next) < 0) this.insideFade = this.insideGoal
      this.island.setAlpha(1 - this.insideFade)
      this.updateFill()
    }
    if (!settled(this.atmosphere, this.goal)) {
      ;[this.atmosphere, this.speed] = stepAtmosphere(this.atmosphere, this.speed, this.goal, dt)
      this.look = lookOf(this.atmosphere)
      this.applyLook()
    }
    // The sun follows the island, so its shadows stay sharp wherever the floors are.
    const { cx, cy } = this.box
    const z = this.foot
    const [sx, sy, sz] = this.look.sunFrom
    const far = 130 / (Math.hypot(sx, sy, sz) || 1)
    this.sun.target.position.set(cx, cy, z)
    this.sun.position.set(cx + sx * far, cy + sy * far, z + sz * far)
    this.sun.target.updateMatrixWorld()
    this.island.update(dt, this.time, this.atmosphere)
    for (const c of this.clouds) {
      c.position.x += c.userData.speed * dt
      if (c.position.x > cx + this.box.hx * 1.8) c.position.x = cx - this.box.hx * 1.8
    }
    if (this.rain.visible) {
      const p = this.rain.geometry.getAttribute('position') as THREE.BufferAttribute
      const arr = p.array as Float32Array
      for (let i = 0; i < arr.length; i += 6) {
        let zz = arr[i + 2] - 42 * dt
        if (zz < -2) zz += SKY_TOP
        arr[i + 2] = zz
        arr[i + 5] = zz + 1.6
      }
      p.needsUpdate = true
    }
    if (this.snow.visible) {
      const p = this.snow.geometry.getAttribute('position') as THREE.BufferAttribute
      const arr = p.array as Float32Array
      for (let i = 0; i < arr.length; i += 3) {
        let zz = arr[i + 2] - 3.2 * dt
        if (zz < -2) zz += SKY_TOP
        arr[i + 2] = zz
        arr[i] += Math.sin(this.time * 0.8 + i) * 0.6 * dt
      }
      p.needsUpdate = true
    }
  }

  // ---------------------------------------------------------- the MapLibre layer

  private repaint() {
    this.map?.triggerRepaint()
  }

  /** The custom layer that draws the diorama with the map's own camera. */
  layer(): maplibregl.CustomLayerInterface {
    return {
      id: 'diorama',
      type: 'custom',
      renderingMode: '3d',
      onAdd: (map, gl) => {
        this.map = map
        const renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true })
        renderer.autoClear = false
        renderer.shadowMap.enabled = true
        renderer.shadowMap.type = THREE.PCFShadowMap
        renderer.toneMapping = THREE.NeutralToneMapping
        renderer.toneMappingExposure = this.look.exposure
        renderer.outputColorSpace = THREE.SRGBColorSpace
        // Glass and metal reflect a painted world: sky, cloud, and a horizon of the island's own trees.
        const pmrem = new THREE.PMREMGenerator(renderer)
        const painted = reflectionTexture(this.scenery.trees.map((kind) => TREE_TONES[kind].leaves[1]))
        this.scene.environment = pmrem.fromEquirectangular(painted).texture
        // The panorama is drawn y up; the island stands z up.
        this.scene.environmentRotation.set(Math.PI / 2, 0, 0)
        painted.dispose()
        pmrem.dispose()
        this.renderer = renderer
        // Where the building's frame sits on the map, so its metres line up with the labels and picking.
        const { frame } = this.options
        const o = maplibregl.MercatorCoordinate.fromLngLat(frame.toMap([0, 0]), 0)
        const x = maplibregl.MercatorCoordinate.fromLngLat(frame.toMap([1, 0]), 0)
        const y = maplibregl.MercatorCoordinate.fromLngLat(frame.toMap([0, 1]), 0)
        const up = maplibregl.MercatorCoordinate.fromLngLat(frame.toMap([0, 0]), 1).z - o.z
        this.model.set(
          x.x - o.x, y.x - o.x, 0, o.x,
          x.y - o.y, y.y - o.y, 0, o.y,
          0, 0, up, o.z,
          0, 0, 0, 1,
        )
      },
      render: (gl) => {
        const renderer = this.renderer
        const map = this.map
        if (!renderer || !map) return
        const now = performance.now()
        this.tick(Math.min(0.05, (now - this.last) / 1000))
        this.last = now
        this.updateCamera(map)
        renderer.resetState()
        if (!this.warmed) {
          this.warmed = true
          this.warm(renderer)
        }
        renderer.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
        renderer.render(this.scene, this.camera)
        drawStats.current = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }
        // Clouds drift and weather falls, so the diorama keeps drawing.
        map.triggerRepaint()
      },
      onRemove: () => this.dispose(),
    }
  }

  private warmed = false
  /**
   * Compile the see-through version of every material while the view loads.
   * Floors and the island fade by turning their materials see-through, which
   * needs other shaders; compiled on first use, they stall the first time the
   * floors open or a floor is entered.
   */
  private warm(renderer: THREE.WebGLRenderer) {
    const flipped = new Set<THREE.Material>()
    this.scene.traverse((o) => {
      const mats = (o as THREE.Mesh).material
      if (!mats) return
      for (const m of Array.isArray(mats) ? mats : [mats]) {
        if (m.transparent || flipped.has(m)) continue
        m.transparent = true
        m.needsUpdate = true
        flipped.add(m)
      }
    })
    // The depth-only twins are hidden until something fades; compile theirs too.
    const twins = [...this.roofTwins, ...this.floors.flatMap((p) => [...p.twins, ...p.interiorTwins])].map(({ twin }) => twin)
    for (const t of twins) t.visible = true
    renderer.compile(this.scene, this.camera)
    for (const t of twins) t.visible = false
    for (const m of flipped) {
      m.transparent = false
      m.needsUpdate = true
    }
  }

  /**
   * three.js lights a scene in the camera's own space, so it needs the camera
   * as a position and a direction, not only MapLibre's combined matrix. The eye
   * is the point that matrix sends to infinity; the projection is what is left.
   */
  private readonly mvp = new THREE.Matrix4()
  private readonly inv = new THREE.Matrix4()
  private readonly eye = new THREE.Vector3()
  private readonly ahead = new THREE.Vector3()
  private readonly upward = new THREE.Vector3()
  private readonly v4 = new THREE.Vector4()
  private updateCamera(map: maplibregl.Map) {
    const main = map.transform.getProjectionDataForCustomLayer(false).mainMatrix
    this.mvp.fromArray(Array.from(main)).multiply(this.model)
    this.inv.copy(this.mvp).invert()
    const point = (x: number, y: number, z: number, w: number, out: THREE.Vector3) => {
      this.v4.set(x, y, z, w).applyMatrix4(this.inv)
      return out.set(this.v4.x / this.v4.w, this.v4.y / this.v4.w, this.v4.z / this.v4.w)
    }
    point(0, 0, 1, 0, this.eye)
    point(0, 0, 0.5, 1, this.ahead)
    point(0, 0.5, 0.5, 1, this.upward).sub(this.ahead)
    const cam = this.camera
    cam.matrixAutoUpdate = false
    cam.matrixWorldAutoUpdate = false
    cam.matrixWorld.lookAt(this.eye, this.ahead, this.upward).setPosition(this.eye)
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert()
    cam.projectionMatrix.copy(this.mvp).multiply(cam.matrixWorld)
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  }

  dispose() {
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.geometry && !Object.values(UNIT).includes(m.geometry as never)) m.geometry.dispose()
      const mats = m.material
      if (mats) for (const mat of Array.isArray(mats) ? mats : [mats]) {
        const map = (mat as THREE.MeshStandardMaterial).map
        map?.dispose()
        mat.dispose()
      }
    })
    this.scene.environment?.dispose()
    this.renderer?.dispose()
    this.renderer = null
    drawStats.current = null
    this.map = null
  }
}

