// The building as a miniature diorama, drawn with three.js inside the 3D
// view's MapLibre map (a custom layer). MapLibre keeps the camera, the
// gestures and the screen maths the labels, picking and room framing use;
// three.js draws everything you see: the island the building stands on, the
// floors with their furnished rooms, the trees, lamps and people around it,
// and the sky, light and weather.
//
// Everything comes from the building data by rule (the outline, the floors,
// each room's shape and kind), so any building gets the same look with no
// building-specific work. Plan positions are metres in the building's frame
// (x east, y north); z is metres up, matching the heights the view animates.
import maplibregl from 'maplibre-gl'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { Frame, XY } from '../frame'
import { PALETTE, ROOM_PALETTE } from '../palette'
import { SLAB, STOREY, inPolygon, type RoomPlan, type Scene } from '../scene'
import type { FloorPose } from '../stack'
import { atmosphereGoal, lookOf, settled, stepAtmosphere, type Atmosphere, type Look, type TimeOfDay, type Weather } from './atmosphere'
import { buildFacade } from './facade'
import { furnishRoom, type Part } from './furniture'
import { bands, colourOf, extrude, fade, flakeTexture, instanced, mergeAll, mesh, random, shapeOf, std, tmp, UNIT } from './kit'
import { Island } from './island'
import { buildingBox, centreOf, islandBox, turn, turnAll, type IslandBox } from './layout'
import { tree } from './nature'
import { styleFor, type BuildingStyle } from './styles'

/** How far the island reaches past the building on every side, in metres. */
const TILE_TOP = SLAB + 0.08
const WALL_H = 1.8
const WALL_T = 0.18
/** Clouds and weather sit this high over the island. */
const SKY_TOP = 75

export type FloorView = { focus: number | null; inside: boolean; flat: boolean }

type FloorParts = {
  group: THREE.Group
  /** Slab, tiles, walls and furniture. */
  solid: THREE.MeshStandardMaterial[]
  /** Mullions and cladding: the outside of the building. */
  frame: THREE.MeshStandardMaterial[]
  glass: THREE.MeshStandardMaterial
  edge: THREE.MeshStandardMaterial
  tiles: THREE.BufferGeometry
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
  private readonly roofMats: THREE.MeshStandardMaterial[] = []
  private readonly island: Island
  private readonly style: BuildingStyle
  private readonly sky = new THREE.Group()
  private readonly sun = new THREE.DirectionalLight('#ffffff', 3)
  private readonly hemi = new THREE.HemisphereLight('#ffffff', '#b8c4a8', 1)
  /** Light for the inside of a floor, so a floor in view is bright and readable, day or night. */
  private readonly fill = new THREE.AmbientLight('#FFF3E0', 0)
  private readonly roofMat = std('#DCD8D1', { roughness: 0.9 })
  private readonly cloudMat = std('#FFFFFF', { roughness: 1, transparent: true, opacity: 0.96 })
  /** The entrance canopy's glass, shown only while the ground floor's outside is. */
  private entrancePane: THREE.Mesh | null = null
  private readonly rain: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>
  private readonly snow: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>
  private readonly clouds: THREE.Group[] = []
  /** The island in the building's own direction. */
  private readonly isle: IslandBox
  /** A box round the turned island, square to north, for the sun, the clouds and the weather. */
  private readonly box: { cx: number; cy: number; hx: number; hy: number }
  private atmosphere: Atmosphere = atmosphereGoal('day', 'clear')
  private goal: Atmosphere = atmosphereGoal('day', 'clear')
  private look: Look = lookOf(this.atmosphere)
  private poses: FloorPose[]
  private hover: string | null = null
  private matched = new Set<string>()
  private filtering = false
  private selection: { f: number; group: THREE.Group; mats: THREE.MeshStandardMaterial[] } | null = null
  private last = performance.now()
  private time = 0
  /** How far the island has faded for the view inside a floor, eased in tick(). */
  private insideFade = 0
  private insideGoal = 0

  private readonly options: Options

  constructor(options: Options) {
    this.options = options
    const { scene: plan, count } = options
    this.rooms = new Map(plan.rooms.map((r) => [r.id, r]))
    this.poses = Array.from({ length: count }, () => ({ o: 0, a: 1 }))
    const isle = islandBox(buildingBox(plan.outlines[0]))
    this.isle = isle
    const [cx, cy] = centreOf(isle)
    const cos = Math.abs(Math.cos(isle.angle))
    const sin = Math.abs(Math.sin(isle.angle))
    this.box = { cx, cy, hx: isle.hx * cos + isle.hy * sin, hy: isle.hx * sin + isle.hy * cos }
    this.style = styleFor(options.code)
    this.island = new Island({ box: isle, footprint: plan.outlines[0], style: this.style, name: options.name, code: options.code })

    this.scene.background = new THREE.Color()
    this.scene.add(this.hemi, this.fill, this.sun, this.sun.target, this.island.group, this.island.lamps, this.roof, this.sky)
    this.sun.castShadow = true
    const small = Math.min(window.innerWidth, window.innerHeight) < 700
    this.sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048)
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

    // Low white walls with a darker top edge, so the plan reads from above.
    const wallRings = rooms.flatMap((r) => r.polygons.flatMap((poly) => bands(poly, WALL_T)))
    if (wallRings.length) {
      group.add(mesh(extrude(wallRings, WALL_H - 0.06, SLAB), wall))
      group.add(mesh(extrude(wallRings, 0.06, SLAB + WALL_H - 0.06), wallTop, false))
    }

    // Furniture by room kind.
    const parts = rooms.flatMap(furnishRoom)
    for (const [shape, mat] of [['box', furnitureBox], ['cyl', furnitureCyl], ['leaf', furnitureLeaf]] as const) {
      const m = instanced(parts, shape, mat, TILE_TOP)
      if (m) group.add(m)
    }

    // The outside, in the building's style.
    const { glass, frame } = buildFacade(group, outline, this.style, f === this.options.count - 1)
    const frameMats = [...frame]
    if (f === 0) frameMats.push(...this.buildEntrance(group))
    // A lid over the floor, so a lower wing has a roof where the floor above does not cover it.
    // It shares the roof's material, so it goes when the roof does and the floors open.
    if (f < this.options.count - 1) group.add(mesh(extrude(outline, 0.28, STOREY - 0.3, 0.05), this.roofMat))

    this.scene.add(group)
    const parts2: FloorParts = { group, solid: [slab, tileMat, wall, wallTop, furnitureBox, furnitureCyl, furnitureLeaf], frame: frameMats, glass, edge, tiles }
    this.recolourFloor(f, parts2)
    return parts2
  }

  /**
   * A glass canopy over the entrance, against the front wall where the path
   * arrives: a slim frame in the building's accent colour, timber slats under
   * the glass and two posts.
   */
  private buildEntrance(floor: THREE.Group) {
    // Laid out in the building's own direction, like the island's path.
    const group = new THREE.Group()
    group.rotation.z = this.isle.angle
    floor.add(group)
    const outline = turnAll(this.options.scene.outlines[0], -this.isle.angle)
    const x = this.isle.cx
    // The front wall straight up the path from the island's edge.
    let wall = Infinity
    let front = Infinity
    for (const poly of outline) {
      for (const ring of poly) {
        ring.forEach((p, i) => {
          const q = ring[(i + 1) % ring.length]
          if ((p[0] - x) * (q[0] - x) > 0 || p[0] === q[0]) return
          const y = p[1] + ((x - p[0]) / (q[0] - p[0])) * (q[1] - p[1])
          wall = Math.min(wall, y)
        })
        for (const p of ring) front = Math.min(front, p[1])
      }
    }
    if (!Number.isFinite(wall)) wall = front
    const accent = std(this.style.accent, { roughness: 0.5, metalness: 0.2 })
    const steel = std('#3A3F47', { roughness: 0.45, metalness: 0.4 })
    const slat = std('#B58A5E', { roughness: 0.7 })
    const pane = new THREE.MeshStandardMaterial({ color: '#CFE3EE', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.4, depthWrite: false })
    const w = 8
    const d = 3.4
    const z = 3.5
    const y = wall - d / 2
    const parts: Part[] = [
      // The frame: front and back beams, side beams, and a deep fascia on the front.
      { shape: 'box', x, y: wall - d + 0.1, z: z - 0.05, sx: w, sy: 0.2, sz: 0.5, rot: 0, colour: '#FFFFFF' },
      { shape: 'box', x, y: wall - 0.1, z, sx: w, sy: 0.2, sz: 0.25, rot: 0, colour: '#FFFFFF' },
      ...[-1, 1].map((side): Part => ({ shape: 'box', x: x + side * (w / 2 - 0.1), y, z, sx: 0.2, sy: d, sz: 0.25, rot: 0, colour: '#FFFFFF' })),
    ]
    const slats: Part[] = []
    for (let k = -w / 2 + 0.5; k < w / 2 - 0.3; k += 0.45) slats.push({ shape: 'box', x: x + k, y, z: z - 0.12, sx: 0.12, sy: d - 0.3, sz: 0.08, rot: 0, colour: '#FFFFFF' })
    const posts: Part[] = [-1, 1].map((side) => ({ shape: 'cyl', x: x + side * (w / 2 - 0.35), y: wall - d + 0.35, z: z / 2, sx: 0.18, sy: 0.18, sz: z, rot: 0, colour: '#FFFFFF' }))
    for (const m of [instanced(parts, 'box', accent), instanced(slats, 'box', slat), instanced(posts, 'cyl', steel)]) if (m) group.add(m)
    const glass = mesh(new THREE.BoxGeometry(w - 0.3, d - 0.3, 0.05), pane, false)
    glass.position.set(x, y, z + 0.14)
    group.add(glass)
    this.entrancePane = glass
    return [accent, steel, slat]
  }

  private buildRoof() {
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
    const leaf = std('#FFFFFF', { roughness: 0.9 })
    const bark = std('#FFFFFF', { roughness: 0.9 })
    const deck = std('#B98A5C', { roughness: 0.8 })
    const brick = std('#8E5B48', { roughness: 0.9 })
    this.roofMat.color.set(style.roofColour)
    this.roof.add(mesh(extrude(outline, 0.4, 0, 0.06), this.roofMat))
    const fits = (x: number, y: number, hw: number, hh: number) =>
      ([[x - hw, y - hh], [x + hw, y - hh], [x + hw, y + hh], [x - hw, y + hh]] as XY[]).every((c) => outline.some((poly) => inPolygon(turn(c, angle), poly)))
    const units: Part[] = []
    const panels: Part[] = []
    const greens: Part[] = []
    const decks: Part[] = []
    const chimneys: Part[] = []
    if (style.roof === 'slate') {
      // A stepped slate roof: two tiers set back from the edge, with chimneys.
      for (const [inset, z, h] of [[1.4, 0.4, 1.3], [3.8, 1.7, 1.1]] as const) {
        const tier = outline.flatMap((poly) => {
          const inner = bands([poly[0]], inset * 2)[0]?.[1]
          return inner ? [[inner]] : []
        })
        if (tier.length) this.roof.add(mesh(extrude(tier, h, z, 0.05), this.roofMat))
      }
      for (let x = b.minX + 6; x < b.maxX - 5; x += 9) {
        for (let y = b.minY + 6; y < b.maxY - 5; y += 9) {
          if (fits(x, y, 5, 5) && rnd() < 0.3) chimneys.push({ shape: 'box', x, y, z: 3.4, sx: 1.2, sy: 1.6, sz: 2.4, rot: 0, colour: '#FFFFFF' }, { shape: 'box', x, y, z: 4.65, sx: 1.45, sy: 1.85, sz: 0.2, rot: 0, colour: '#FFFFFF' })
        }
      }
    } else {
      this.roof.add(mesh(extrude(outline.flatMap((poly) => bands([poly[0]], 0.5)), 1.1, 0.3, 0.05), std(style.wall, { roughness: 0.72 })))
      for (let x = b.minX + 6; x < b.maxX - 5; x += 7) {
        for (let y = b.minY + 6; y < b.maxY - 5; y += 6) {
          if (!fits(x, y, 3, 2.5)) continue
          const r = rnd()
          if (style.roof === 'garden') {
            // A roof garden: small trees, planting and timber decks.
            if (r < 0.35) greens.push(...tree(rnd, x, y, style.trees[Math.floor(rnd() * style.trees.length)], 0.42).parts.map((p) => ({ ...p, z: p.z + 0.4 })))
            else if (r < 0.75) for (let k = 0; k < 6; k++) greens.push({ shape: 'leaf', x: x + (rnd() - 0.5) * 4, y: y + (rnd() - 0.5) * 3.5, z: 0.9, sx: 1.6, sy: 1.6, sz: 1.1, rot: 0, colour: rnd() < 0.2 ? style.flowers[0] : '#6FA35C' })
            else decks.push({ shape: 'box', x, y, z: 0.5, sx: 5.4, sy: 4.4, sz: 0.2, rot: 0, colour: '#FFFFFF' })
          } else if (r < 0.22) units.push({ shape: 'box', x, y, z: 1.25, sx: 3.6, sy: 2.6, sz: 1.7, rot: 0, colour: '#FFFFFF' })
          else if (r < 0.6) for (const dy of [-1.4, 0, 1.4]) panels.push({ shape: 'box', x, y: y + dy, z: 1.1, sx: 5, sy: 1.1, sz: 0.08, rot: 0, colour: '#FFFFFF' })
          else if (r < 0.8) greens.push({ shape: 'leaf', x, y, z: 1.2, sx: 2.2, sy: 2.2, sz: 1.6, rot: 0, colour: '#6FA65C' }, { shape: 'leaf', x: x + 1, y: y + 0.6, z: 1.3, sx: 1.6, sy: 1.6, sz: 1.3, rot: 0, colour: style.flowers[0] })
        }
      }
    }
    const meshes = [instanced(units, 'box', unit), instanced(panels, 'box', panel, 0, -0.35), instanced(greens, 'leaf', leaf), instanced(greens, 'cyl', bark), instanced(decks, 'box', deck), instanced(chimneys, 'box', brick)]
    for (const m of meshes) if (m) fittings.add(m)
    this.roofMats.push(this.roofMat, unit, panel, leaf, bark, deck, brick)
    this.roof.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
      if (m && !this.roofMats.includes(m)) this.roofMats.push(m)
    })
  }

  private buildSky() {
    const rnd = random(`${this.options.name}-sky`)
    const { cx, cy, hx, hy } = this.box
    for (let k = 0; k < 6; k++) {
      const cloud = new THREE.Group()
      const puffs = 4 + Math.floor(rnd() * 3)
      for (let i = 0; i < puffs; i++) {
        const m = new THREE.Mesh(UNIT.leaf, this.cloudMat)
        const r = 4 + rnd() * 4
        m.scale.set(r * 2, r * 1.6, r * 1.3)
        m.position.set((i - puffs / 2) * 5 + rnd() * 2, (rnd() - 0.5) * 4, rnd() * 3)
        cloud.add(m)
      }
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

  /** Where each floor is and how see-through, from the view's floor animation. */
  setFloors(poses: FloorPose[], roof: number, view: FloorView) {
    this.poses = poses
    const { focus, inside } = view
    this.insideGoal = inside ? 1 : 0
    this.floors.forEach((parts, f) => {
      const { o, a } = poses[f]
      parts.group.position.z = o
      parts.group.visible = a > 0.01
      const on = f === focus
      const above = inside && focus !== null && f > focus
      const solid = above ? a * 0.4 : a
      for (const m of parts.solid) fade(m, solid)
      for (const m of parts.frame) fade(m, above || (on && inside) ? 0 : focus === null || on ? a : a * 0.35)
      if (f === 0 && this.entrancePane) this.entrancePane.visible = parts.frame[0].visible && parts.frame[0].opacity > 0.5
      const glass = above ? 0 : on ? (inside ? 0.05 : 0.14) : focus === null ? this.style.glassOpacity : a * 0.3
      parts.glass.opacity = glass
      parts.glass.visible = glass > 0.005
      parts.edge.color.set(focus === null ? '#E6DFD2' : on ? PALETTE.edgeCurrent : PALETTE.edgeOther)
      fade(parts.edge, focus === null || on ? a : Math.min(0.5, a * 3.5))
      if (this.selection?.f === f) for (const m of this.selection.mats) fade(m, solid)
    })
    const top = poses[poses.length - 1]
    this.roof.position.z = top.o + STOREY
    for (const m of this.roofMats) fade(m, roof)
    this.roof.visible = roof > 0.01
    // The island stands under the ground floor; inside a floor it fades away so the floor is clear.
    this.island.group.position.z = poses[0].o
    this.island.lamps.position.z = poses[0].o
    this.sky.position.z = poses[0].o
    this.repaint()
  }

  setHover(id: string | null) {
    if (id === this.hover) return
    const before = this.hover
    this.hover = id
    for (const r of [before, id]) if (r) this.recolourRoom(r)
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
    const room = id === null ? undefined : this.rooms.get(id)
    if (room) {
      const tile = std(PALETTE.selected, { roughness: 0.7 })
      const wall = std(PALETTE.selectedWall, { roughness: 0.6 })
      const group = new THREE.Group()
      group.add(mesh(extrude(room.polygons, 0.3, TILE_TOP - 0.02), tile, false))
      group.add(mesh(extrude(room.polygons.flatMap((poly) => bands(poly, WALL_T + 0.04)), WALL_H + 0.06, SLAB), wall))
      this.floors[room.f].group.add(group)
      this.selection = { f: room.f, group, mats: [tile, wall] }
      for (const m of this.selection.mats) fade(m, this.poses[room.f]?.a ?? 1)
    }
    this.repaint()
  }

  setAtmosphere(time: TimeOfDay, weather: Weather) {
    this.goal = atmosphereGoal(time, weather)
    this.repaint()
  }

  private tileColour(room: RoomPlan) {
    if (room.id === this.hover) return PALETTE.hover
    if (this.matched.has(room.id)) return PALETTE.match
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
    colourOf(look.sky, this.scene.background as THREE.Color)
    colourOf(look.sunColour, this.sun.color)
    this.sun.intensity = look.sun
    colourOf(look.hemiSky, this.hemi.color)
    colourOf(look.hemiGround, this.hemi.groundColor)
    this.hemi.intensity = look.hemi
    this.scene.environmentIntensity = 0.85 - 0.75 * this.atmosphere.night
    this.island.applyLook(look, this.atmosphere)
    // The roof takes the snow; snow catches what light there is, so it stays pale blue at night.
    this.roofMat.color.set(this.style.roofColour).lerp(new THREE.Color('#F2F5F8'), look.frost)
    this.roofMat.emissive.set('#9FB2D9')
    this.roofMat.emissiveIntensity = look.frost * (0.12 + 0.3 * this.atmosphere.night)
    this.roofMat.roughness = 0.9 - 0.5 * look.wet
    // Lit windows, and rooms that glow warm at night.
    for (const parts of this.floors) {
      parts.glass.emissiveIntensity = look.glow * 1.25
      for (const m of parts.solid) {
        m.emissive.set('#FFE2B5')
        m.emissiveIntensity = look.glow * 0.14
      }
    }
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
      this.atmosphere = stepAtmosphere(this.atmosphere, this.goal, dt)
      this.look = lookOf(this.atmosphere)
      this.applyLook()
    }
    // The sun follows the island, so its shadows stay sharp wherever the floors are.
    const { cx, cy } = this.box
    const z = this.poses[0]?.o ?? 0
    this.sun.target.position.set(cx, cy, z)
    this.sun.position.set(cx - 75, cy + 60, z + 95)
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
        renderer.shadowMap.type = THREE.PCFSoftShadowMap
        renderer.toneMapping = THREE.NeutralToneMapping
        renderer.toneMappingExposure = 0.95
        renderer.outputColorSpace = THREE.SRGBColorSpace
        const pmrem = new THREE.PMREMGenerator(renderer)
        this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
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
    renderer.compile(this.scene, this.camera)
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
    this.map = null
  }
}

