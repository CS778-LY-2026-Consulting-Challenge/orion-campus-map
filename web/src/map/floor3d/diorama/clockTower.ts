// The ClockTower (105), the campus's landmark, drawn closer to the real
// building than the shared styles: white stone, gabled tile roofs behind
// parapets, and an eight-sided tower with lancets, clock faces, a ring of
// pinnacles and a tiled dome.
//
// It is placed by rule from the floors' outlines: the last big floor is the
// attic under the roofs, the small ones above it are the tower.
import * as THREE from 'three'
import type { XY } from '../frame'
import { SLAB, STOREY } from '../scene'
import { alongWalls, facadeGlass, type Facade } from './facade'
import { bands, clockTexture, extrude, mergeAll, mesh, std, stoneTexture, UNIT } from './kit'
import { turnAll } from './layout'
import type { BuildingStyle } from './styles'
import { cornersOf, gableEnds, levelsOf, sticksOut, type GableEnd, type Level } from './wings'

/** A thing placed once or many times: where, how big and which way round. */
type Place = { x: number; y: number; z: number; sx: number; sy: number; sz: number; rot: number }

/** Many copies of one shape in one draw call. */
function copies(geo: THREE.BufferGeometry, mat: THREE.Material, places: Place[]) {
  const m = new THREE.InstancedMesh(geo, mat, places.length)
  const o = new THREE.Object3D()
  places.forEach((p, i) => {
    o.position.set(p.x, p.y, p.z)
    o.rotation.set(0, 0, p.rot)
    o.scale.set(p.sx, p.sy, p.sz)
    o.updateMatrix()
    m.setMatrixAt(i, o.matrix)
  })
  m.castShadow = true
  m.receiveShadow = true
  return m
}

const flat = (geo: THREE.BufferGeometry) => {
  const g = geo.index ? geo.toNonIndexed() : geo
  g.computeVertexNormals()
  return g
}

/** A window light with a pointed head, one unit each way, standing up along a wall. */
function archGeometry() {
  const s = new THREE.Shape([new THREE.Vector2(-0.5, -0.5), new THREE.Vector2(0.5, -0.5), new THREE.Vector2(0.5, 0.22)])
  s.quadraticCurveTo(0.42, 0.36, 0, 0.5)
  s.quadraticCurveTo(-0.42, 0.36, -0.5, 0.22)
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.5).rotateX(Math.PI / 2)
}

/** A gothic pinnacle, one unit wide and tall: a little shaft, gables, a crocketed spike and a ball on its tip. */
function pinnacleGeometry() {
  const up = (g: THREE.BufferGeometry, z: number) => flat(g.rotateX(Math.PI / 2).translate(0, 0, z))
  const parts = [
    up(new THREE.CylinderGeometry(0.34, 0.4, 0.36, 8), 0.18),
    up(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 8), 0.37),
    up(new THREE.ConeGeometry(0.34, 0.56, 8), 0.66),
    flat(new THREE.OctahedronGeometry(0.5).scale(0.2, 0.2, 0.08).translate(0, 0, 0.95)),
  ]
  // Leaves curling off the spike's four sides.
  for (let row = 0; row < 3; row++) for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2
    const r = 0.27 - row * 0.085
    parts.push(flat(new THREE.OctahedronGeometry(0.5).scale(0.24, 0.24, 0.075).translate(Math.cos(a) * r, Math.sin(a) * r, 0.5 + row * 0.14)))
  }
  return mergeAll(parts)
}

/** A carved leaf in the tower's panels, one unit wide: two blades meeting at a point. */
function leafGeometry() {
  return mergeAll([-1, 1].map((side) => new THREE.BoxGeometry(0.66, 1, 0.2).rotateY(side * 0.75).translate(side * 0.23, 0, 0)))
}

/** The tiled dome, its base at height 0 and `r` across from the middle, gathered in ribs. */
function domeGeometry(r: number) {
  const profile = [[1, 0], [1, 0.12], [0.94, 0.3], [0.82, 0.52], [0.63, 0.72], [0.42, 0.87], [0.22, 0.98], [0.1, 1.12], [0.04, 1.3]]
  const ribs = 48
  const g = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x * r, y * r)), ribs).rotateX(Math.PI / 2)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const spoke = Math.floor(i / profile.length)
    if (spoke % 3 === 0) p.setXYZ(i, p.getX(i) * 1.06, p.getY(i) * 1.06, p.getZ(i))
  }
  g.computeVertexNormals()
  return g
}

/** Half the tower's width, middle to face, and its storeys above the top floor. */
const FACE = 3.95
const SHAFT_TOP = 10.8
const SIDES = Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 4)

/** Above the attic's floor: the flat roof, the top of the parapet round it, and how far the gables rise from there. */
const DECK = 2.2
const PARAPET = 2.7
const RISE = 3

export class ClockTower {
  /** The tower's stone, which goes when the roof does. */
  readonly stone: THREE.MeshStandardMaterial
  private readonly louvre = std('#4C5862', { roughness: 0.5, emissive: '#FFC27A', emissiveIntensity: 0 })
  private readonly clock = std('#FFFFFF', { roughness: 0.6 })
  private readonly arch = archGeometry()
  private readonly pinnacle = pinnacleGeometry()
  private readonly levels: Level[]
  /** The floors in the building's own direction. */
  private readonly outlines: XY[][][][]
  private readonly angle: number
  private readonly style: BuildingStyle

  constructor(outlines: XY[][][][], angle: number, style: BuildingStyle) {
    this.levels = levelsOf(outlines)
    this.outlines = outlines.map((outline) => turnAll(outline, -angle).map(([ring]) => [ring]))
    this.angle = angle
    this.style = style
    this.stone = std(style.frame)
    this.clock.map = this.clock.emissiveMap = clockTexture()
  }

  /** A group turned to the building's own direction, so everything in it can be square. */
  private turned(group: THREE.Group) {
    const inner = new THREE.Group()
    inner.rotation.z = this.angle
    group.add(inner)
    return inner
  }

  /** The middle of the tower. */
  private get middle(): XY {
    const points = this.outlines[this.outlines.length - 1].flatMap(([ring]) => ring)
    const xs = points.map((p) => p[0])
    const ys = points.map((p) => p[1])
    return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]
  }

  /** The tower's eight sides, `face` metres from its middle. */
  private octagon(face: number): XY[][] {
    const [cx, cy] = this.middle
    const r = face / Math.cos(Math.PI / 8)
    const ring = SIDES.map((a): XY => [cx + r * Math.cos(a + Math.PI / 8), cy + r * Math.sin(a + Math.PI / 8)])
    return [[...ring, ring[0]]]
  }

  /** The outside walls of one floor. */
  facade(group: THREE.Group, f: number): Facade {
    const glass = facadeGlass(this.style)
    const wall = std(this.style.wall, { map: stoneTexture() })
    const trim = std(this.style.frame)
    const inner = this.turned(group)
    const level = this.levels[f]
    if (level === 'main') this.storey(inner, f, wall, trim, glass)
    else if (level === 'attic') {
      const rings = this.outlines[f].flat()
      inner.add(mesh(extrude(bands(rings, 0.5), PARAPET - SLAB, SLAB), wall))
      inner.add(mesh(extrude(bands(rings, 0.75), 0.22, PARAPET, 0.04), trim))
      inner.add(mesh(extrude(bands(rings, 0.75), 0.3, SLAB, 0.04), trim))
    } else if (level === 'base') this.base(inner, f, trim, glass)
    else {
      inner.add(mesh(extrude(bands(this.octagon(FACE + 0.1), 0.5), 0.3, SLAB), trim))
      inner.add(mesh(extrude(bands(this.octagon(FACE - 0.15), 0.3), STOREY - SLAB, SLAB), trim))
      this.shaft(inner, trim, glass, 0, STOREY, STOREY * 0.12, STOREY + 2.2)
    }
    return { glass, frame: [wall, trim] }
  }

  /** A storey of the main building: rough stone, paired lancets, and a great window in each gable end. */
  private storey(group: THREE.Group, f: number, wall: THREE.Material, trim: THREE.Material, glass: THREE.Material) {
    const rings = this.outlines[f].map(([ring]) => [...cornersOf(ring), cornersOf(ring)[0]])
    const ground = f === 0
    const top = this.levels[f + 1] !== 'main'
    group.add(mesh(extrude(bands(rings, 0.4), STOREY - SLAB, SLAB), wall))
    group.add(mesh(extrude(bands(rings, 0.55), 0.16, SLAB), trim))
    // The ground floor stands on a battered base.
    if (ground) group.add(mesh(extrude(bands(rings, 0.8), 1.1, -0.3), wall))

    const surrounds: Place[] = []
    const hoods: Place[] = []
    const bars: Place[] = []
    const panes: Place[] = []
    const lancets: Place[] = []
    const ends = rings.flatMap(gableEnds)
    /** Glass `w` by `h` metres standing on height `z`, `d` metres out from the wall: pointed, or square with a transom. */
    const light = (x: number, y: number, rot: number, out: XY, d: number, w: number, h: number, z: number, pointed: boolean) => {
      const at = (extra: number) => ({ x: x + out[0] * (d + extra), y: y + out[1] * (d + extra), rot })
      ;(pointed ? lancets : panes).push({ ...at(0), z: z + h / 2, sx: w, sy: 0.06, sz: h })
      if (!pointed) bars.push({ ...at(0.02), z: z + h * 0.66, sx: w, sy: 0.1, sz: 0.09 })
    }
    for (const { middle: [x, y], length, out, rot } of ends) {
      if (ground) continue
      // A bay of smooth stone holding one window of three lights over both storeys.
      const w = Math.min(6.6, length - 3)
      surrounds.push({ x: x + out[0] * 0.35, y: y + out[1] * 0.35, z: (STOREY + SLAB) / 2 + (top ? -0.1 : 0), sx: w, sy: 0.5, sz: STOREY - SLAB + (top ? -0.2 : 0), rot })
      for (const k of [-1, 0, 1]) {
        const t = k * (w / 3 - 0.12)
        light(x + Math.cos(rot) * t, y + Math.sin(rot) * t, rot, out, 0.62, w / 3 - 0.55, top ? 3.1 - Math.abs(k) * 0.35 : 2.7, SLAB + (top ? 0.45 : 0.75), top)
      }
      for (const k of [-1.5, -0.5, 0.5, 1.5]) {
        const t = k * (w / 3 - 0.12)
        bars.push({ x: x + Math.cos(rot) * t + out[0] * 0.66, y: y + Math.sin(rot) * t + out[1] * 0.66, z: STOREY / 2, sx: 0.22, sy: 0.3, sz: STOREY, rot })
      }
    }
    for (const ring of rings) {
      alongWalls(ring, 3.1, (x, y, rot, out) => {
        if (!ground && ends.some((e) => Math.hypot(e.middle[0] - x, e.middle[1] - y) < e.length / 2)) return
        const h = ground ? 1.7 : top ? 2.9 : 2.4
        const z = SLAB + (ground ? 1.2 : 0.8)
        const pointed = top
        const hood = { x: x + out[0] * 0.2, y: y + out[1] * 0.2, z: z + h / 2 + 0.06, sx: 1.95, sy: 0.16, sz: h + 0.5, rot }
        ;(pointed ? hoods : surrounds).push(hood)
        surrounds.push({ x: x + out[0] * 0.28, y: y + out[1] * 0.28, z: z - 0.22, sx: 2.2, sy: 0.4, sz: 0.16, rot })
        for (const t of [-0.42, 0.42]) light(x + Math.cos(rot) * t, y + Math.sin(rot) * t, rot, out, 0.3, 0.68, h, z, pointed)
      }, 1.1)
    }
    if (surrounds.length) group.add(copies(UNIT.box, trim, surrounds))
    if (bars.length) group.add(copies(UNIT.box, trim, bars))
    if (hoods.length) group.add(copies(this.arch, trim, hoods))
    for (const [geo, list] of [[UNIT.box, panes], [this.arch, lancets]] as const) {
      if (!list.length) continue
      const m = copies(geo, glass, list)
      m.castShadow = false
      group.add(m)
    }
  }

  /** The tower's base: smooth stone and tall lancets. */
  private base(group: THREE.Group, f: number, trim: THREE.Material, glass: THREE.Material) {
    const rings = this.outlines[f].map(([ring]) => [...cornersOf(ring), cornersOf(ring)[0]])
    group.add(mesh(extrude(bands(rings, 0.4), STOREY - SLAB, SLAB), trim))
    group.add(mesh(extrude(bands(rings, 0.7), 0.3, STOREY - 0.6, 0.04), trim))
    const hoods: Place[] = []
    const panes: Place[] = []
    for (const ring of rings) alongWalls(ring, 1.5, (x, y, rot, out) => {
      hoods.push({ x: x + out[0] * 0.24, y: y + out[1] * 0.24, z: 1.95, sx: 1.05, sy: 0.12, sz: 3.1, rot })
      panes.push({ x: x + out[0] * 0.3, y: y + out[1] * 0.3, z: 1.9, sx: 0.6, sy: 0.06, sz: 2.7, rot })
    }, 0.4)
    group.add(copies(this.arch, trim, hoods))
    const m = copies(this.arch, glass, panes)
    m.castShadow = false
    group.add(m)
  }

  /** The tower's eight sides from height `from` to `to`: a pier at each corner, and between them two lancets from `low` to `high`. */
  private shaft(group: THREE.Group, trim: THREE.Material, glass: THREE.Material, from: number, to: number, low: number, high: number) {
    const [cx, cy] = this.middle
    const r = FACE / Math.cos(Math.PI / 8)
    const piers = SIDES.map((a): Place => ({ x: cx + r * Math.cos(a + Math.PI / 8), y: cy + r * Math.sin(a + Math.PI / 8), z: (from + to) / 2, sx: 0.95, sy: 0.95, sz: to - from, rot: a + Math.PI / 8 }))
    const ribs = SIDES.map((a): Place => ({ x: cx + (FACE + 0.1) * Math.cos(a), y: cy + (FACE + 0.1) * Math.sin(a), z: (from + to) / 2, sx: 0.26, sy: 0.4, sz: to - from, rot: a + Math.PI / 2 }))
    group.add(copies(UNIT.box, trim, [...piers, ...ribs]))
    const top = Math.min(to, high)
    const panes = SIDES.flatMap((a) => [-1, 1].map((side): Place => ({ ...this.onFace(a, side * 0.66, 0.04), z: (low + top) / 2, sx: 0.74, sy: 0.08, sz: top - low })))
    // Cut square where the next stage carries them on up.
    const m = copies(high > to ? UNIT.box : this.arch, glass, panes)
    m.castShadow = false
    group.add(m)
  }

  /** A spot on the tower's side facing direction `a`, `along` metres off its middle and `d` metres out from it. */
  private onFace(a: number, along: number, d: number) {
    const [cx, cy] = this.middle
    const rot = a + Math.PI / 2
    return { x: cx + (FACE + d) * Math.cos(a) + along * Math.cos(rot), y: cy + (FACE + d) * Math.sin(a) + along * Math.sin(rot), rot }
  }

  /** The roof over a floor: the gables over the attic and the parapet of the tower's base. False for a floor that has a plain one. */
  cover(group: THREE.Group, f: number, deck: THREE.Material, tiles: THREE.Material): boolean {
    const level = this.levels[f]
    if (level === 'main') return false
    const inner = this.turned(group)
    const rings = this.outlines[f].map(([ring]) => [...cornersOf(ring), cornersOf(ring)[0]])
    if (level === 'attic') {
      inner.add(mesh(extrude(this.outlines[f], 0.2, DECK - 0.2), deck))
      this.gables(inner, f, tiles)
      // The tower comes up through the roof.
      if (this.levels[f + 1] === 'base') inner.add(mesh(extrude(bands(this.outlines[f + 1].flat(), 0.5), STOREY + SLAB - DECK, DECK), this.stone))
    } else if (level === 'base') {
      inner.add(mesh(extrude(this.outlines[f], 0.28, STOREY - 0.3), deck))
      // A parapet of pointed crests between pinnacles.
      inner.add(mesh(extrude(bands(rings, 0.5), 0.7, STOREY - 0.3), this.stone))
      const crests: Place[] = []
      const pinnacles: Place[] = []
      for (const ring of rings) {
        alongWalls(ring, 1.15, (x, y, rot) => crests.push({ x, y, z: STOREY + 0.9, sx: 0.95, sy: 0.4, sz: 2.1, rot }), 0.4)
        const pts = cornersOf(ring)
        const out = sticksOut(pts)
        pts.forEach(([x, y], i) => { if (out[i]) pinnacles.push({ x, y, z: STOREY - 0.2, sx: 1.5, sy: 1.5, sz: 4.2, rot: Math.PI / 8 }) })
      }
      // Each stands on a buttress that runs down the tower's corner.
      const buttresses = pinnacles.map((p) => ({ ...p, z: (STOREY - 2) / 2, sx: 1, sy: 1, sz: STOREY + 2, rot: 0 }))
      inner.add(copies(this.arch, this.stone, crests), copies(this.pinnacle, this.stone, pinnacles), copies(UNIT.box, this.stone, buttresses))
    }
    return true
  }

  /** A gabled roof over each wing, behind the parapet, with a stone gable at its end. */
  private gables(group: THREE.Group, f: number, tiles: THREE.Material) {
    const slopes: number[] = []
    const uv: number[] = []
    const quad = (a: number[], b: number[], c: number[], d: number[], up: number) => {
      slopes.push(...a, ...b, ...c, ...a, ...c, ...d)
      uv.push(0, 0, 0, 0, 0, up, 0, 0, 0, up, 0, up)
    }
    for (const ring of this.outlines[f].flat()) {
      const pts = cornersOf(ring)
      const ends = gableEnds(ring)
      const done = new Set<GableEnd>()
      for (const end of ends) {
        if (done.has(end)) continue
        const [ox, oy] = end.out
        // The wing's other end faces the opposite way, straight across; one without runs into the roof it joins.
        const facing = ends.find((e) => e.out[0] * ox + e.out[1] * oy < -0.9 && Math.abs((e.middle[0] - end.middle[0]) * oy - (e.middle[1] - end.middle[1]) * ox) < 1)
        if (facing) done.add(facing)
        const back = (p: XY) => (end.middle[0] - p[0]) * ox + (end.middle[1] - p[1]) * oy
        const beside = pts.filter((p) => back(p) > 2 && Math.abs((p[0] - end.middle[0]) * oy - (p[1] - end.middle[1]) * ox) < end.length / 2 + 1)
        const depth = facing ? back(facing.middle) : Math.min(...beside.map(back)) + end.length * 0.4
        const rise = facing ? RISE : RISE * 0.9
        const half = end.length / 2 - 0.55
        const at = (along: number, depthIn: number, z: number) => [end.middle[0] - ox * depthIn - oy * along, end.middle[1] - oy * depthIn + ox * along, z]
        const up = Math.hypot(half, rise)
        const far = facing ? depth - 0.4 : depth
        quad(at(-half, 0.4, DECK), at(-half, far, DECK), at(0, far, DECK + rise), at(0, 0.4, DECK + rise), up)
        quad(at(half, far, DECK), at(half, 0.4, DECK), at(0, 0.4, DECK + rise), at(0, far, DECK + rise), up)
        for (const e of facing ? [end, facing] : [end]) this.gable(group, e, rise)
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(slopes, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geo.computeVertexNormals()
    group.add(mesh(geo, tiles))
  }

  /** A stone gable over a wing's end wall, with a coping along its slopes. */
  private gable(group: THREE.Group, { middle, length, rot }: GableEnd, rise: number) {
    const raised = (half: number, foot: number, peak: number, thick: number) => {
      const s = new THREE.Shape([new THREE.Vector2(-half, foot), new THREE.Vector2(half, foot), new THREE.Vector2(half, foot + 0.5), new THREE.Vector2(0.5, peak), new THREE.Vector2(-0.5, peak), new THREE.Vector2(-half, foot + 0.5)])
      return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2).rotateX(Math.PI / 2)
    }
    const place = (geo: THREE.BufferGeometry) => {
      const m = mesh(geo, this.stone)
      m.position.set(middle[0], middle[1], 0)
      m.rotation.z = rot
      group.add(m)
    }
    const half = length / 2 + 0.1
    place(raised(half, PARAPET, DECK + rise + 0.45, 0.6))
    // The coping: the same gable's edge, a little proud of it.
    const coping = new THREE.Shape([new THREE.Vector2(-half - 0.2, PARAPET + 0.4), new THREE.Vector2(-half - 0.2, PARAPET + 0.7), new THREE.Vector2(-0.6, DECK + rise + 0.75), new THREE.Vector2(0.6, DECK + rise + 0.75), new THREE.Vector2(half + 0.2, PARAPET + 0.7), new THREE.Vector2(half + 0.2, PARAPET + 0.4), new THREE.Vector2(0.5, DECK + rise + 0.45), new THREE.Vector2(-0.5, DECK + rise + 0.45)])
    place(new THREE.ExtrudeGeometry(coping, { depth: 0.9, bevelEnabled: false }).translate(0, 0, -0.45).rotateX(Math.PI / 2))
  }

  /** The top of the tower, standing on the top floor: the rest of its shaft, the clock faces, the pinnacles and the dome. */
  crown(group: THREE.Group, tiles: THREE.Material) {
    const inner = this.turned(group)
    const [cx, cy] = this.middle
    inner.add(mesh(extrude([this.octagon(FACE)], SHAFT_TOP, 0), this.stone))
    inner.add(mesh(extrude([this.octagon(FACE + 0.55)], 0.4, SHAFT_TOP - 0.2, 0.08), this.stone))
    this.shaft(inner, this.stone, this.louvre, 0, SHAFT_TOP, -0.2, 4.6)

    // Above the lancets, panels of carved leaves hang in shadow, shorter under a clock.
    const shade: Place[] = []
    const leaves: Place[] = []
    const gables: Place[] = []
    const discs: Place[] = []
    SIDES.forEach((a, k) => {
      const clock = k % 2 === 0
      const top = clock ? 8 : SHAFT_TOP - 0.5
      for (const side of [-0.66, 0.66]) {
        shade.push({ ...this.onFace(a, side, 0.02), z: (5 + top) / 2, sx: 0.96, sy: 0.06, sz: top - 5 })
        for (let z = 5.3; z < top - 0.1; z += 0.62) leaves.push({ ...this.onFace(a, side, 0.14), z, sx: 0.92, sy: 0.2, sz: 1 })
      }
      if (clock) discs.push({ ...this.onFace(a, 0, 0.34), z: 9.3, sx: 1, sy: 1, sz: 1 })
      // A pointed gable over each side.
      gables.push({ ...this.onFace(a, 0, 0.2), z: SHAFT_TOP + 0.9, sx: 2.2, sy: 0.45, sz: 3 })
    })
    inner.add(copies(this.arch, this.louvre, shade), copies(leafGeometry(), this.stone, leaves), copies(this.arch, this.stone, gables))
    for (const p of discs) {
      const face = new THREE.Group()
      face.add(mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.3, 32), this.stone).translateY(0.1))
      const dial = mesh(new THREE.CircleGeometry(1.28, 40).rotateX(Math.PI / 2), this.clock, false)
      dial.position.y = -0.1
      face.add(dial)
      face.position.set(p.x, p.y, p.z)
      face.rotation.z = p.rot
      inner.add(face)
    }

    const r = FACE / Math.cos(Math.PI / 8) + 0.1
    const pinnacles = SIDES.map((a): Place => ({ x: cx + r * Math.cos(a + Math.PI / 8), y: cy + r * Math.sin(a + Math.PI / 8), z: SHAFT_TOP - 0.2, sx: 1.6, sy: 1.6, sz: 5, rot: a }))
    const tips = SIDES.map((a): Place => ({ ...this.onFace(a, 0, 0.2), z: SHAFT_TOP + 2.2, sx: 0.8, sy: 0.8, sz: 2.2 }))
    const spire: Place = { x: cx, y: cy, z: SHAFT_TOP + 3.6, sx: 0.8, sy: 0.8, sz: this.style.rise - SHAFT_TOP - 3.6, rot: 0 }
    inner.add(copies(this.pinnacle, this.stone, [...pinnacles, ...tips, spire]))

    const dome = mesh(domeGeometry(3.5), tiles)
    dome.position.set(cx, cy, SHAFT_TOP + 0.1)
    inner.add(dome)
  }

  /** The clock is white by day; it and the belfry light up with the windows. */
  light(windows: number, night: number) {
    this.clock.emissive.set('#FFFFFF').lerp(new THREE.Color('#FFE2A8'), windows)
    this.clock.emissiveIntensity = Math.max(0.4 * (1 - night), windows * 0.9)
    this.louvre.emissiveIntensity = windows * 0.7
  }
}
