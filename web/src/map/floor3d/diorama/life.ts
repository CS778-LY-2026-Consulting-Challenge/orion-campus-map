// What moves on the island: people walking and chatting, gulls circling,
// butterflies over the flowers, and petals drifting down from the trees.
// Each kind keeps its own state and moves a little every frame.
import * as THREE from 'three'
import type { XY } from '../frame'
import type { Shedder } from './nature'

type Random = () => number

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

const materials = new Map<string, THREE.MeshStandardMaterial>()
const paint = (colour: string) => {
  let m = materials.get(colour)
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.75 })
    materials.set(colour, m)
  }
  return m
}
export const peopleMaterials = () => [...materials.values()]

type Person = { root: THREE.Group; legs: THREE.Group[]; arms: THREE.Group[]; body: THREE.Group; umbrella: THREE.Group }

/**
 * A small person, about 2.3 m tall so they read at diorama scale, standing on
 * z = 0 and facing +x. Outfits vary: trousers or a skirt, short or long hair,
 * a bun or a cap, a backpack, and an umbrella that opens when it rains.
 */
function person(rnd: Random): Person {
  const pick = <T>(list: T[]) => list[Math.floor(rnd() * list.length)]
  const skin = paint(pick(SKIN))
  const top = paint(pick(TOPS))
  const bottom = paint(pick(BOTTOMS))
  const hair = paint(pick(HAIR))
  const shoe = paint('#26272B')
  const root = new THREE.Group()
  // Built standing up along y, then turned so y is up in the map (z) and the face looks along +x.
  const body = new THREE.Group()
  body.rotation.set(Math.PI / 2, 0, Math.PI / 2, 'ZXY')
  body.scale.setScalar(1.32)
  root.add(body)
  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = true
    parent.add(m)
    return m
  }
  const legs = [-0.1, 0.1].map((x) => {
    const pivot = new THREE.Group()
    pivot.position.set(x, 0.92, 0)
    add(pivot, BODY.leg, bottom)
    add(pivot, BODY.shoe, shoe)
    body.add(pivot)
    return pivot
  })
  add(body, BODY.torso, top, 0, 1.24, 0).scale.set(1.12, 1, 0.78)
  if (rnd() < 0.3) add(body, BODY.skirt, paint(pick(TOPS)), 0, 0.86, 0)
  add(body, BODY.neck, skin, 0, 1.56, 0)
  add(body, BODY.head, skin, 0, 1.74, 0)
  const style = rnd()
  if (style < 0.15) {
    add(body, BODY.cap, paint(pick(TOPS)), 0, 1.86, 0)
    add(body, BODY.brim, paint(pick(TOPS)), 0, 1.83, 0.16)
  } else {
    add(body, BODY.hair, hair, 0, 1.76, -0.01)
    if (style < 0.45) add(body, BODY.longHair, hair, 0, 1.62, -0.09)
    else if (style < 0.6) add(body, BODY.bun, hair, 0, 1.86, -0.13)
  }
  if (rnd() < 0.5) add(body, BODY.bag, paint(pick(BAGS)), 0, 1.24, -0.2)
  const arms = [-0.27, 0.27].map((x) => {
    const pivot = new THREE.Group()
    pivot.position.set(x, 1.45, 0)
    pivot.rotation.z = x < 0 ? -0.08 : 0.08
    add(pivot, BODY.arm, top)
    add(pivot, BODY.hand, skin)
    body.add(pivot)
    return pivot
  })
  // The umbrella, held up in the right hand, hidden until it rains.
  const umbrella = new THREE.Group()
  add(umbrella, BODY.stick, paint('#3A3F47'), 0.27, 1.75, 0.42)
  add(umbrella, BODY.canopy, paint(pick(UMBRELLAS)), 0.2, 2.42, 0.3)
  umbrella.visible = false
  body.add(umbrella)
  return { root, legs, arms, body, umbrella }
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

export class People {
  readonly group = new THREE.Group()
  private readonly walkers: Walker[] = []
  private readonly idlers: Idler[] = []

  /** `pace` scales a route's walking speed: below 1 for a stroll. */
  constructor(rnd: Random, routes: { route: XY[]; loop: boolean; count: number; pace?: number }[], spots: { p: XY; facing: number }[]) {
    for (const { route, loop, count, pace = 1 } of routes) {
      const length = routeLength(route, loop)
      if (length < 2) continue
      for (let k = 0; k < count; k++) {
        const w: Walker = { ...person(rnd), route, length, loop, s: rnd() * length, speed: (1.4 + rnd() * 0.8) * pace, phase: rnd() * 6, dir: rnd() < 0.5 ? 1 : -1 }
        this.walkers.push(w)
        this.group.add(w.root)
      }
    }
    for (const { p, facing } of spots) {
      const i: Idler = { ...person(rnd), phase: rnd() * 6 }
      i.root.position.set(p[0], p[1], 0)
      i.root.rotation.z = facing
      i.arms[0].rotation.x = -0.25
      this.idlers.push(i)
      this.group.add(i.root)
    }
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
      w.root.position.set(p[0], p[1], 0)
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

type Petal = { x: number; y: number; z: number; vz: number; spin: number; sway: number; tree: Shedder; rest: number }

export class Petals {
  readonly mesh: THREE.InstancedMesh
  readonly material = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.7, side: THREE.DoubleSide })
  private readonly petals: Petal[] = []
  private readonly m = new THREE.Matrix4()
  private readonly q = new THREE.Quaternion()
  private readonly e = new THREE.Euler()
  private readonly v = new THREE.Vector3()
  private readonly s = new THREE.Vector3(0.24, 0.17, 1)

  private readonly rnd: Random

  constructor(rnd: Random, trees: Shedder[], count: number) {
    this.rnd = rnd
    this.mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 6), this.material, Math.max(1, trees.length ? count : 0))
    this.mesh.frustumCulled = false
    const colour = new THREE.Color()
    for (let k = 0; k < this.mesh.count; k++) {
      const tree = trees[k % trees.length]
      const p: Petal = { x: 0, y: 0, z: 0, vz: 0, spin: 0, sway: 0, tree, rest: 0 }
      this.respawn(p)
      p.z = rnd() * tree.z
      this.petals.push(p)
      this.mesh.setColorAt(k, colour.set(tree.colour))
    }
  }

  private respawn(p: Petal) {
    const a = this.rnd() * Math.PI * 2
    const d = Math.sqrt(this.rnd()) * p.tree.r
    p.x = p.tree.x + Math.cos(a) * d
    p.y = p.tree.y + Math.sin(a) * d
    p.z = p.tree.z - this.rnd() * 1.5
    p.vz = 0.55 + this.rnd() * 0.5
    p.spin = this.rnd() * 6
    p.sway = this.rnd() * 6
    p.rest = 0
  }

  /** `wind` pushes petals sideways; `rate` speeds their fall, as rain does. */
  update(dt: number, time: number, wind: number, rate: number) {
    this.petals.forEach((p, k) => {
      if (p.rest > 0) {
        p.rest -= dt
        if (p.rest <= 0) this.respawn(p)
      } else {
        p.z -= p.vz * rate * dt
        p.x += (Math.sin(time * 1.3 + p.sway) * 0.6 + wind) * dt
        p.y += Math.cos(time * 1.1 + p.sway) * 0.4 * dt
        p.spin += dt * 2.5
        if (p.z <= 0.04) {
          p.z = 0.04
          p.rest = 2 + this.rnd() * 3
        }
      }
      const flat = p.rest > 0
      this.q.setFromEuler(this.e.set(flat ? 0 : Math.sin(p.spin) * 1.2, flat ? 0 : Math.cos(p.spin * 0.7), p.spin))
      this.m.compose(this.v.set(p.x, p.y, p.z), this.q, this.s)
      this.mesh.setMatrixAt(k, this.m)
    })
    this.mesh.instanceMatrix.needsUpdate = true
  }
}
