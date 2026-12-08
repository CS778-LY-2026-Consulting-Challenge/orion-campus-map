// What moves on the island: people walking and chatting, gulls circling,
// butterflies over the flowers, and petals drifting down from the trees.
// Each kind keeps its own state and moves a little every frame.
import * as THREE from 'three'
import type { XY } from '../frame'
import { toon, UNIT } from './kit'
import type { Shedder } from './trees'

type Random = () => number
/** A normally distributed number, mostly between -2 and 2. */
const gauss = (rnd: Random) => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())

// ------------------------------------------------------------ people

const SKIN = ['#F1CFAE', '#E0B08A', '#C68B62', '#8D5A3C', '#F5D9C0']
const HAIR = ['#2B211C', '#4A3324', '#7A5233', '#1E1E22', '#C9A06A', '#8C2F25']
const TOPS = ['#D9573B', '#3F6FA8', '#E3A33B', '#5C8F62', '#7A5A9E', '#2F3640', '#E07A8F', '#F4F1EA', '#2F7F7A']
const BOTTOMS = ['#2F3640', '#3E4A61', '#6B5A4A', '#1F2933', '#8C7A64']
const BAGS = ['#2F3640', '#9E3D32', '#3A5F8A', '#D9A441']

/** Shared shapes, built once; people only differ in colour and outfit. */
const BODY = {
  leg: new THREE.CapsuleGeometry(0.1, 0.62, 4, 10).translate(0, -0.42, 0),
  shoe: new THREE.BoxGeometry(0.15, 0.09, 0.27).translate(0, -0.86, 0.05),
  torso: new THREE.CapsuleGeometry(0.19, 0.4, 4, 12),
  skirt: new THREE.CylinderGeometry(0.2, 0.33, 0.5, 14),
  arm: new THREE.CapsuleGeometry(0.065, 0.46, 4, 8).translate(0, -0.27, 0),
  hand: new THREE.SphereGeometry(0.068, 10, 8).translate(0, -0.56, 0),
  neck: new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10),
  head: new THREE.SphereGeometry(0.17, 16, 12),
  hair: new THREE.SphereGeometry(0.18, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
  longHair: new THREE.CapsuleGeometry(0.15, 0.26, 4, 10).scale(1.1, 1, 0.6),
  bun: new THREE.SphereGeometry(0.08, 10, 8),
  cap: new THREE.CylinderGeometry(0.18, 0.18, 0.09, 14),
  brim: new THREE.BoxGeometry(0.26, 0.025, 0.16),
  bag: new THREE.BoxGeometry(0.3, 0.38, 0.14),
  stick: new THREE.CylinderGeometry(0.018, 0.018, 1.3, 6),
  canopy: new THREE.ConeGeometry(0.78, 0.32, 10),
}

const UMBRELLAS = ['#C0504D', '#3F6FA8', '#2F3640', '#E3A33B', '#5C8F62', '#E07A8F', '#F4F1EA']

/** One cel-shaded material for everyone; each part's colour is its instance colour. */
const PEOPLE = toon('#FFFFFF')
export const peopleMaterials = () => [PEOPLE]

type Shape = keyof typeof BODY
/** One shape of one person: drawn with that shape's instances, coloured `colour`, hidden with the umbrella when it is down. */
type Piece = { node: THREE.Object3D; shape: Shape; colour: string; withUmbrella: boolean }

type Person = { root: THREE.Group; legs: THREE.Group[]; arms: THREE.Group[]; body: THREE.Group; umbrella: THREE.Group; pieces: Piece[] }

/**
 * A small person, about 2.3 m tall so they read at diorama scale, standing on
 * z = 0 and facing +x. Outfits vary: trousers or a skirt, short or long hair,
 * a bun or a cap, a backpack, and an umbrella that opens when it rains.
 */
function person(rnd: Random): Person {
  const pick = <T>(list: T[]) => list[Math.floor(rnd() * list.length)]
  const skin = pick(SKIN)
  const top = pick(TOPS)
  const bottom = pick(BOTTOMS)
  const hair = pick(HAIR)
  const shoe = '#26272B'
  const pieces: Piece[] = []
  let underUmbrella = false
  const root = new THREE.Group()
  // Built standing up along y, then turned so y is up in the map (z) and the face looks along +x.
  const body = new THREE.Group()
  body.rotation.set(Math.PI / 2, 0, Math.PI / 2, 'ZXY')
  body.scale.setScalar(1.32)
  root.add(body)
  // Each part is a placed node; People draws all parts of a shape as one instanced mesh.
  const add = (parent: THREE.Object3D, shape: Shape, colour: string, x = 0, y = 0, z = 0) => {
    const node = new THREE.Object3D()
    node.position.set(x, y, z)
    parent.add(node)
    pieces.push({ node, shape, colour, withUmbrella: underUmbrella })
    return node
  }
  const legs = [-0.1, 0.1].map((x) => {
    const pivot = new THREE.Group()
    pivot.position.set(x, 0.92, 0)
    add(pivot, 'leg', bottom)
    add(pivot, 'shoe', shoe)
    body.add(pivot)
    return pivot
  })
  add(body, 'torso', top, 0, 1.24, 0).scale.set(1.12, 1, 0.78)
  if (rnd() < 0.3) add(body, 'skirt', pick(TOPS), 0, 0.86, 0)
  add(body, 'neck', skin, 0, 1.56, 0)
  add(body, 'head', skin, 0, 1.74, 0)
  const style = rnd()
  if (style < 0.15) {
    add(body, 'cap', pick(TOPS), 0, 1.86, 0)
    add(body, 'brim', pick(TOPS), 0, 1.83, 0.16)
  } else {
    add(body, 'hair', hair, 0, 1.76, -0.01)
    if (style < 0.45) add(body, 'longHair', hair, 0, 1.62, -0.09)
    else if (style < 0.6) add(body, 'bun', hair, 0, 1.86, -0.13)
  }
  if (rnd() < 0.5) add(body, 'bag', pick(BAGS), 0, 1.24, -0.2)
  const arms = [-0.27, 0.27].map((x) => {
    const pivot = new THREE.Group()
    pivot.position.set(x, 1.45, 0)
    pivot.rotation.z = x < 0 ? -0.08 : 0.08
    add(pivot, 'arm', top)
    add(pivot, 'hand', skin)
    body.add(pivot)
    return pivot
  })
  // The umbrella, held up in the right hand, hidden until it rains.
  const umbrella = new THREE.Group()
  underUmbrella = true
  add(umbrella, 'stick', '#3A3F47', 0.27, 1.75, 0.42)
  add(umbrella, 'canopy', pick(UMBRELLAS), 0.2, 2.42, 0.3)
  umbrella.visible = false
  body.add(umbrella)
  return { root, legs, arms, body, umbrella, pieces }
}

type Walker = Person & { route: XY[]; length: number; s: number; speed: number; phase: number; loop: boolean; dir: 1 | -1 }
type Idler = Person & { phase: number }

function routeLength(route: XY[], loop: boolean) {
  let len = 0
  const n = loop ? route.length : route.length - 1
  for (let i = 0; i < n; i++) {
    const a = route[i]
    const b = route[(i + 1) % route.length]
    len += Math.hypot(b[0] - a[0], b[1] - a[1])
  }
  return len
}

/** Where a walker is `s` metres along its route, and which way it faces. */
function along(route: XY[], s: number, loop: boolean): { p: XY; heading: number } {
  const n = loop ? route.length : route.length - 1
  for (let i = 0; i < n; i++) {
    const a = route[i]
    const b = route[(i + 1) % route.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (s <= len || i === n - 1) {
      const t = len ? Math.min(1, s / len) : 0
      return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], heading: Math.atan2(b[1] - a[1], b[0] - a[0]) }
    }
    s -= len
  }
  return { p: route[0], heading: 0 }
}

/**
 * Everyone on the island. Each person is a small tree of placed parts that
 * moves every frame; all the parts of one shape, everyone's heads say, are
 * drawn as one instanced mesh. Twenty people of twenty parts each are so a
 * few dozen draw calls instead of several hundred.
 */
export class People {
  readonly group = new THREE.Group()
  private readonly walkers: Walker[] = []
  private readonly idlers: Idler[] = []
  /** Each piece's mesh and its instance in it. */
  private readonly slots: { piece: Piece; mesh: THREE.InstancedMesh; index: number }[] = []
  private readonly meshes: THREE.InstancedMesh[] = []
  /** A soft shadow under each person. */
  private readonly shadows: THREE.InstancedMesh
  private readonly hidden = new THREE.Matrix4().makeScale(0, 0, 0)
  private readonly m = new THREE.Matrix4()
  private readonly ground: (x: number, y: number) => number

  /**
   * `pace` scales a route's walking speed: below 1 for a stroll. `ground` gives the height people stand at
   * (the paving stands above the lawn); `shadow` is the material of the shadows under them.
   */
  constructor(rnd: Random, routes: { route: XY[]; loop: boolean; count: number; pace?: number }[], spots: { p: XY; facing: number }[],
    ground: (x: number, y: number) => number, shadow: THREE.Material) {
    this.ground = ground
    for (const { route, loop, count, pace = 1 } of routes) {
      const length = routeLength(route, loop)
      if (length < 2) continue
      for (let k = 0; k < count; k++) {
        this.walkers.push({ ...person(rnd), route, length, loop, s: rnd() * length, speed: (1.4 + rnd() * 0.8) * pace, phase: rnd() * 6, dir: rnd() < 0.5 ? 1 : -1 })
      }
    }
    for (const { p, facing } of spots) {
      const i: Idler = { ...person(rnd), phase: rnd() * 6 }
      i.root.position.set(p[0], p[1], ground(p[0], p[1]))
      i.root.rotation.z = facing
      i.arms[0].rotation.x = -0.25
      this.idlers.push(i)
    }
    const everyone = [...this.walkers, ...this.idlers]
    const byShape = new Map<Shape, Piece[]>()
    for (const piece of everyone.flatMap((who) => who.pieces)) byShape.set(piece.shape, [...(byShape.get(piece.shape) ?? []), piece])
    const colour = new THREE.Color()
    for (const [shape, pieces] of byShape) {
      const mesh = new THREE.InstancedMesh(BODY[shape], PEOPLE, pieces.length)
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      mesh.castShadow = true
      // People move about, so the mesh's bounds are never fixed.
      mesh.frustumCulled = false
      pieces.forEach((piece, index) => {
        mesh.setColorAt(index, colour.set(piece.colour))
        this.slots.push({ piece, mesh, index })
      })
      this.meshes.push(mesh)
      this.group.add(mesh)
    }
    this.shadows = new THREE.InstancedMesh(UNIT.blob, shadow, Math.max(1, everyone.length))
    this.shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.shadows.frustumCulled = false
    this.group.add(this.shadows)
    this.update(0, 0, 1, 0)
  }

  /** `pace` speeds people up or slows them down; past a little `rain`, umbrellas go up. */
  update(dt: number, time: number, pace: number, rain: number) {
    const umbrellas = rain > 0.25
    for (const w of this.walkers) {
      w.s += w.speed * pace * dt * w.dir
      if (w.loop) w.s = ((w.s % w.length) + w.length) % w.length
      else if (w.s > w.length || w.s < 0) {
        w.dir = w.dir === 1 ? -1 : 1
        w.s = Math.min(w.length, Math.max(0, w.s))
      }
      const { p, heading } = along(w.route, w.s, w.loop)
      w.root.position.set(p[0], p[1], this.ground(p[0], p[1]))
      w.root.rotation.z = heading + (w.dir === -1 ? Math.PI : 0)
      w.phase += dt * w.speed * pace * 3.2
      const swing = Math.sin(w.phase) * 0.55 * Math.min(1, pace * 2)
      w.legs[0].rotation.x = swing
      w.legs[1].rotation.x = -swing
      w.arms[0].rotation.x = -swing * 0.7
      w.arms[1].rotation.x = umbrellas ? -0.9 : swing * 0.7
      w.umbrella.visible = umbrellas
      w.body.position.z = Math.abs(Math.cos(w.phase)) * 0.06
    }
    // People standing about shift their weight and gesture now and then.
    for (const i of this.idlers) {
      i.body.rotation.z = Math.sin(time * 0.8 + i.phase) * 0.04
      i.arms[1].rotation.x = umbrellas ? -0.9 : Math.max(0, Math.sin(time * 1.3 + i.phase)) * -0.6
      i.umbrella.visible = umbrellas
    }
    // Copy where every part is now into its instance, and put a shadow under each person.
    const everyone = [...this.walkers, ...this.idlers]
    everyone.forEach((who, k) => {
      who.root.updateMatrixWorld(true)
      const { x, y, z } = who.root.position
      this.m.makeScale(1.4, 1.4, 1).setPosition(x, y, z + 0.015)
      this.shadows.setMatrixAt(k, this.m)
    })
    for (const { piece, mesh, index } of this.slots) mesh.setMatrixAt(index, piece.withUmbrella && !umbrellas ? this.hidden : piece.node.matrixWorld)
    for (const mesh of this.meshes) mesh.instanceMatrix.needsUpdate = true
    this.shadows.instanceMatrix.needsUpdate = true
  }
}

// ------------------------------------------------------------ gulls

type Gull = { root: THREE.Group; wings: THREE.Group[]; cx: number; cy: number; r: number; z: number; speed: number; a: number; flap: number }

export class Birds {
  readonly group = new THREE.Group()
  private readonly gulls: Gull[] = []
  readonly materials = [new THREE.MeshStandardMaterial({ color: '#F6F6F2', roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: '#6E737B', roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: '#E0A43A', roughness: 0.6 })]

  constructor(rnd: Random, cx: number, cy: number, reach: number) {
    const [white, grey, beak] = this.materials
    const body = new THREE.SphereGeometry(0.35, 12, 8).scale(1.7, 0.75, 0.7)
    const head = new THREE.SphereGeometry(0.2, 10, 8)
    const bill = new THREE.ConeGeometry(0.06, 0.25, 6).rotateZ(-Math.PI / 2)
    const wing = new THREE.BoxGeometry(0.5, 1.3, 0.04).translate(0, 0.65, 0)
    for (let k = 0; k < 6; k++) {
      const root = new THREE.Group()
      root.add(new THREE.Mesh(body, white))
      const h = new THREE.Mesh(head, white)
      h.position.set(0.55, 0, 0.12)
      root.add(h)
      const b = new THREE.Mesh(bill, beak)
      b.position.set(0.8, 0, 0.1)
      root.add(b)
      const wings = [1, -1].map((side) => {
        const pivot = new THREE.Group()
        pivot.scale.y = side
        const m = new THREE.Mesh(wing, grey)
        pivot.add(m)
        root.add(pivot)
        return pivot
      })
      root.scale.setScalar(1.6)
      this.group.add(root)
      this.gulls.push({ root, wings, cx: cx + (rnd() - 0.5) * reach, cy: cy + (rnd() - 0.5) * reach, r: 14 + rnd() * 22, z: 24 + rnd() * 16, speed: 0.25 + rnd() * 0.2, a: rnd() * 6, flap: rnd() * 6 })
    }
  }

  update(dt: number, time: number) {
    for (const g of this.gulls) {
      g.a += g.speed * dt
      g.root.position.set(g.cx + Math.cos(g.a) * g.r, g.cy + Math.sin(g.a) * g.r, g.z + Math.sin(time * 0.5 + g.flap) * 1.5)
      g.root.rotation.set(0.25, 0, g.a + Math.PI / 2, 'ZXY')
      // Flap for a while, then glide.
      const flapping = Math.sin(time * 0.4 + g.flap) > -0.2
      const beat = flapping ? Math.sin(time * 9 + g.flap) * 0.7 : 0.12
      for (const w of g.wings) w.rotation.x = beat
    }
  }
}

// ------------------------------------------------------------ butterflies

type Butterfly = { root: THREE.Group; wings: THREE.Mesh[]; home: XY; a: number; b: number }

export class Butterflies {
  readonly group = new THREE.Group()
  private readonly flies: Butterfly[] = []
  readonly materials: THREE.MeshStandardMaterial[] = []

  constructor(rnd: Random, homes: XY[], colours: string[]) {
    const wing = new THREE.CircleGeometry(0.28, 10).scale(1, 0.75, 1).translate(0, 0.26, 0)
    homes.forEach((home, k) => {
      const mat = new THREE.MeshStandardMaterial({ color: colours[k % colours.length], roughness: 0.6, side: THREE.DoubleSide })
      this.materials.push(mat)
      const root = new THREE.Group()
      const wings = [1, -1].map((side) => {
        const m = new THREE.Mesh(wing, mat)
        m.scale.y = side
        root.add(m)
        return m
      })
      this.group.add(root)
      this.flies.push({ root, wings, home, a: rnd() * 6, b: rnd() * 6 })
    })
  }

  update(time: number) {
    for (const f of this.flies) {
      const t = time * 0.6 + f.a
      f.root.position.set(f.home[0] + Math.sin(t) * 2.2 + Math.sin(t * 2.3) * 0.6, f.home[1] + Math.cos(t * 0.8) * 2.2, 1.4 + Math.sin(t * 1.7 + f.b) * 0.5)
      f.root.rotation.z = t * 0.8
      const flap = Math.sin(time * 18 + f.b) * 1.1
      f.wings[0].rotation.x = flap
      f.wings[1].rotation.x = -flap
    }
  }
}

// ------------------------------------------------------------ falling petals

/** A petal: falling (tumbling and drifting), lying on the ground, or fading away there. */
type Petal = {
  pos: THREE.Vector3; vel: THREE.Vector3; q: THREE.Quaternion; axis: THREE.Vector3; rest: THREE.Quaternion
  spin: number; phase: number; fall: number; size: number; tree: Shedder
  state: 'falling' | 'lying'; t: number; life: number
}

/**
 * Flowers or petals falling from the trees: jacaranda trumpets tumbling down
 * whole, or the petals and leaves of the others.
 */
export class Petals {
  readonly mesh: THREE.InstancedMesh
  readonly material: THREE.MeshToonMaterial
  private readonly petals: Petal[] = []
  private readonly m = new THREE.Matrix4()
  private readonly turn = new THREE.Quaternion()
  private readonly s = new THREE.Vector3()
  private readonly rnd: Random
  private readonly ground: (x: number, y: number) => number
  private readonly trumpets: boolean
  readonly shape: 'trumpet' | 'petal'

  /** `ground` gives the height of the surface a petal lands on; `shape` is what falls. */
  constructor(rnd: Random, trees: Shedder[], count: number, ground: (x: number, y: number) => number, shape: 'trumpet' | 'petal') {
    this.rnd = rnd
    this.ground = ground
    this.shape = shape
    this.trumpets = shape === 'trumpet'
    this.material = toon('#FFFFFF', { side: THREE.DoubleSide, vertexColors: this.trumpets })
    this.mesh = new THREE.InstancedMesh(UNIT[shape], this.material, Math.max(1, trees.length ? count : 0))
    this.mesh.frustumCulled = false
    const colour = new THREE.Color()
    const white = new THREE.Color('#FFFFFF')
    for (let k = 0; k < this.mesh.count; k++) {
      const tree = trees[k % trees.length]
      const p: Petal = {
        pos: new THREE.Vector3(), vel: new THREE.Vector3(), q: new THREE.Quaternion(), axis: new THREE.Vector3(1, 0, 0), rest: new THREE.Quaternion(),
        spin: 0, phase: 0, fall: 0, size: 0, tree, state: 'falling', t: 0, life: 0,
      }
      this.spawn(p)
      // Start spread through the fall, so the first frame is not a sudden shower.
      p.pos.z -= rnd() * (p.pos.z - ground(p.pos.x, p.pos.y))
      this.petals.push(p)
      this.mesh.setColorAt(k, colour.set(tree.colour).lerp(white, rnd() * 0.35))
    }
  }

  /**
   * Shake `count` petals loose from `tree` at `at`: they burst out a little and
   * then flutter down. Petals lying on the ground go first, then those
   * farthest into their fall.
   */
  burst(at: THREE.Vector3, tree: Shedder, count: number) {
    const r = this.rnd
    const order = this.petals.map((p, i) => ({ p, i })).sort((a, b) => (a.p.state === b.p.state ? a.p.pos.z - b.p.pos.z : a.p.state === 'lying' ? -1 : 1))
    const colour = new THREE.Color()
    const white = new THREE.Color('#FFFFFF')
    // The flower clusters nearest the tap let go most; a few come from farther round the crown.
    const near = [...tree.spots].sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y, a.z - at.z) - Math.hypot(b.x - at.x, b.y - at.y, b.z - at.z))
    const close = near.slice(0, Math.max(3, Math.round(near.length * 0.3)))
    order.slice(0, count).forEach(({ p, i }, k) => {
      p.tree = tree
      this.spawn(p)
      const from = k % 4 === 3 ? near[Math.floor(r() * near.length)] : close[Math.floor(r() * close.length)]
      if (from) p.pos.set(from.x + gauss(r) * from.r * 0.7, from.y + gauss(r) * from.r * 0.7, from.z + gauss(r) * from.r * 0.5)
      // A small puff outwards and up, then they flutter down.
      p.vel.set(gauss(r) * 0.45, gauss(r) * 0.45, -0.05 + r() * 0.45)
      this.mesh.setColorAt(i, colour.set(tree.colour).lerp(white, r() * 0.35))
    })
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }

  private spawn(p: Petal) {
    const r = this.rnd
    // From one of the tree's flower clusters, so blossom leaves the blossom.
    const spot = p.tree.spots[Math.floor(r() * p.tree.spots.length)]
    if (spot) p.pos.set(spot.x + gauss(r) * spot.r * 0.6, spot.y + gauss(r) * spot.r * 0.6, spot.z + gauss(r) * spot.r * 0.4)
    else p.pos.set(p.tree.x, p.tree.y, p.tree.z)
    p.vel.set(0, 0, 0)
    p.axis.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize()
    p.spin = (1.2 + r() * 1.6) * (r() < 0.5 ? -1 : 1)
    p.q.setFromAxisAngle(p.axis, r() * Math.PI * 2)
    p.phase = r() * Math.PI * 2
    p.fall = 0.3 + r() * 0.22
    p.size = this.trumpets ? 0.32 + r() * 0.12 : 0.28 + r() * 0.14
    p.state = 'falling'
    p.t = 0
  }

  /**
   * `wind` pushes petals sideways; `rate` speeds their fall, as rain does. A
   * falling petal's speed eases towards a slow, wavering fall and a sideways
   * flutter, so it drifts and rocks rather than sliding. It tumbles as it
   * falls, settles flat where it lands, lies there a few seconds and then
   * shrinks away, and another starts from the crown.
   */
  update(dt: number, time: number, wind: number, rate: number) {
    const k = Math.min(1, dt * 1.6)
    this.petals.forEach((p, i) => {
      if (p.state === 'falling') {
        const fx = wind + Math.sin(time * 1.3 + p.phase) * 0.55
        const fy = Math.cos(time * 1.1 + p.phase * 1.3) * 0.4
        const fz = -p.fall * rate * (0.8 + 0.35 * Math.sin(time * 2.2 + p.phase))
        p.vel.x += (fx - p.vel.x) * k
        p.vel.y += (fy - p.vel.y) * k
        p.vel.z += (fz - p.vel.z) * k
        p.pos.addScaledVector(p.vel, dt)
        p.q.multiply(this.turn.setFromAxisAngle(p.axis, p.spin * dt))
        const floor = this.ground(p.pos.x, p.pos.y) + 0.04
        if (p.pos.z <= floor) {
          p.pos.z = floor
          p.state = 'lying'
          p.t = 0
          p.life = 2.5 + this.rnd() * 4
          // A trumpet comes to rest on its side; a petal lies flat.
          const side = this.trumpets ? Math.PI / 2 : 0
          p.rest.setFromEuler(new THREE.Euler(side + (this.rnd() - 0.5) * 0.3, (this.rnd() - 0.5) * 0.2, this.rnd() * Math.PI * 2, 'ZXY'))
          if (this.trumpets) p.pos.z += p.size * 0.25
        }
      } else {
        p.t += dt
        // Settles flat in a fraction of a second.
        p.q.slerp(p.rest, Math.min(1, dt * 6))
        if (p.t > p.life + 0.8) this.spawn(p)
      }
      const shrink = p.state === 'lying' && p.t > p.life ? Math.max(0, 1 - (p.t - p.life) / 0.8) : 1
      const size = p.size * shrink
      this.m.compose(p.pos, p.q, this.s.set(size, size, size))
      this.mesh.setMatrixAt(i, this.m)
    })
    this.mesh.instanceMatrix.needsUpdate = true
  }
}
