// The island's trees, grown branch by branch. Each tree has a trunk that
// leans and twists, four or five main limbs set out by the kind of tree, and
// finer branches grown from them by rule (seeded, so a building's island grows
// the same trees on every visit). At the twig tips hang clusters: a dense
// core, ringed with trumpet-shaped flowers on a flowering tree or with leaves
// on a green one, with gaps between the clusters where the light and the
// branches show through.
//
// The wind sways every branch by how far it is from the trunk, so the crown
// moves and the trunk stands, and a tapped tree shivers. Shadows sway with it.
// All the bark is one mesh; cores, flowers and leaves are instanced, so the
// whole grove is a handful of draw calls.
import * as THREE from 'three'
import { toon, UNIT } from './kit'
import { bends, SHAKING_TREES, wind, gust } from './wind'
import type { TreeKind } from './styles'

type Random = () => number
type V3 = THREE.Vector3

const DEG = Math.PI / 180
const TAU = Math.PI * 2
const UP = new THREE.Vector3(0, 0, 1)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** A direction from its bearing (degrees from east) and elevation (degrees above level). */
const dirAzEl = (az: number, el: number) => new THREE.Vector3(Math.cos(el * DEG) * Math.cos(az * DEG), Math.cos(el * DEG) * Math.sin(az * DEG), Math.sin(el * DEG))

// ------------------------------------------------------------ kinds of tree

/**
 * How a kind of tree grows: where the trunk forks, how its main limbs set
 * out (rising at `el[0]` degrees and arching over to `el[1]`), how tall it
 * may grow, and what hangs at its twig tips.
 */
type Habit = {
  fork: [number, number]
  trunk: number
  limbs: number
  el: [[number, number], [number, number]]
  limb: [number, number]
  top: [number, number]
  side: number
  /** Cluster radius, metres. */
  cluster: [number, number]
  /** How many clusters hang down. */
  droop: number
  /**
   * The crown's colours: `core` the shade deep inside a cluster, `flowers` (as
   * trumpets or as open five-petalled blossoms) and `leaves`, either or both.
   */
  crown: { core: string[]; flowers?: string[]; bloom?: 'trumpet' | 'open'; pale?: string; leaves?: string[] }
}

const HABITS: Record<TreeKind | 'poplar', Habit> = {
  // A wide umbrella of violet, arching limbs, many clusters hanging down.
  jacaranda: {
    fork: [2.6, 3.6], trunk: 0.3, limbs: 4, el: [[45, 72], [10, 26]], limb: [4.2, 6.8], top: [11, 13.5], side: 5, cluster: [0.5, 0.78], droop: 0.38,
    crown: { core: ['#6F5FBF', '#7C6FC6', '#8678CF'], flowers: ['#9B93E2', '#B5A6EE', '#C7BBF3'], pale: '#DED4F8' },
  },
  cherry: {
    fork: [1.9, 2.5], trunk: 0.27, limbs: 5, el: [[38, 58], [14, 30]], limb: [3.4, 5], top: [7.5, 9.5], side: 4, cluster: [0.5, 0.74], droop: 0.25,
    crown: { core: ['#D98AA2', '#E39CB2', '#DE94AB'], flowers: ['#F2B5C6', '#F8CAD6', '#FBD9E2'], bloom: 'open', pale: '#FFF2F6' },
  },
  // Broad and low, dark green, with crimson brushes on top.
  pohutukawa: {
    fork: [1.1, 1.7], trunk: 0.34, limbs: 5, el: [[26, 42], [8, 20]], limb: [4, 6], top: [7, 8.5], side: 4, cluster: [0.55, 0.85], droop: 0.1,
    crown: { core: ['#3A6340', '#3F6B45', '#335A39'], leaves: ['#4B7A4F', '#55865A', '#3F6B45'], flowers: ['#D8333F', '#E8484E', '#C21F2D'] },
  },
  green: {
    fork: [2.6, 3.4], trunk: 0.28, limbs: 4, el: [[55, 75], [32, 48]], limb: [3.6, 5.2], top: [11, 13], side: 4, cluster: [0.55, 0.9], droop: 0.06,
    crown: { core: ['#5E9150', '#64985A', '#557F49'], leaves: ['#7DB06A', '#8BBE74', '#6FA35C'] },
  },
  poplar: {
    fork: [1.6, 2.2], trunk: 0.24, limbs: 5, el: [[78, 86], [64, 76]], limb: [6.5, 8.5], top: [14, 16], side: 3, cluster: [0.5, 0.8], droop: 0,
    crown: { core: ['#557F49', '#5E9150', '#4F7F45'], leaves: ['#6FA35C', '#7DB06A', '#86B66F'] },
  },
  golden: {
    fork: [2.4, 3.2], trunk: 0.27, limbs: 4, el: [[50, 70], [26, 42]], limb: [3.8, 5.4], top: [10, 12], side: 4, cluster: [0.55, 0.9], droop: 0.08,
    crown: { core: ['#C98B2A', '#D89A2B', '#B97F25'], leaves: ['#EAC45A', '#E2B13C', '#F0D27A'] },
  },
}

/** Trees that shed: what falls (flowers or leaves) and its colour. */
const SHEDDING: Partial<Record<TreeKind, { shape: 'trumpet' | 'petal'; colour: string }>> = {
  jacaranda: { shape: 'trumpet', colour: '#A898E8' },
  cherry: { shape: 'petal', colour: '#F6C2D0' },
  pohutukawa: { shape: 'petal', colour: '#D8333F' },
  golden: { shape: 'petal', colour: '#E0A93A' },
}

/** Where a tree drops flowers or leaves from: its crown's centre and spread, and its own number. */
export type Shedder = {
  x: number; y: number; z: number; r: number; colour: string; shape: 'trumpet' | 'petal'; tree: number
  /** The tree's flower clusters, where blossom comes loose from. */
  spots: { x: number; y: number; z: number; r: number }[]
}

export type TreeSite = { x: number; y: number; kind: TreeKind; scale: number }

// ------------------------------------------------------------ wind in the shaders

/**
 * Sway a material's vertices in the wind, by `aSway` (0 at the trunk, 1 at
 * the outermost twigs). Applied after instancing, in the island's frame, so
 * neighbouring parts of a crown move together as the wind rolls across.
 *
 * A tapped tree (`aTree`) bends as one: the whole crown is pushed over, most
 * at the twig tips, and springs back and forth until it settles, as a real
 * tree does when its trunk is shaken. Meanwhile each leaf and flower rustles
 * on its own, quickly and a little, rather than in a wave across the crown.
 */
function sway(mat: THREE.Material, key: string) {
  mat.customProgramCacheKey = () => `grove-${key}`
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = wind
    shader.uniforms.uGust = gust
    shader.uniforms.uBend = bends
    shader.vertexShader = `
      attribute float aSway;
      attribute float aTree;
      uniform float uTime;
      uniform float uGust;
      uniform vec3 uBend[${SHAKING_TREES}];
      ${shader.vertexShader}`.replace('#include <project_vertex>', `
      vec4 mvPosition = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      {
        vec3 wp = mvPosition.xyz;
        float ph = dot( wp.xy, vec2( 0.23, 0.17 ) ) + aTree * 1.7;
        float swell = 0.65 + 0.35 * sin( uTime * 0.31 + aTree * 2.1 );
        float sx = sin( uTime * 1.3 + ph ) + 0.35 * sin( uTime * 2.9 + ph * 1.9 );
        float sy = 0.8 * cos( uTime * 1.05 + ph * 1.3 ) + 0.3 * sin( uTime * 2.3 + ph * 0.7 );
        mvPosition.xyz += vec3( sx, sy, -0.12 * abs( sx ) ) * ( 0.11 * uGust * swell * aSway );
        vec3 bend = uBend[ int( mod( aTree + 0.5, ${SHAKING_TREES}.0 ) ) ];
        mvPosition.xy += bend.xy * aSway;
        mvPosition.z -= length( bend.xy ) * 0.22 * aSway;
        #ifdef USE_INSTANCING
          float own = dot( instanceMatrix[3].xyz, vec3( 12.9898, 78.233, 37.719 ) );
          mvPosition.xyz += vec3( sin( uTime * 19.0 + own ), cos( uTime * 17.0 + own * 1.3 ), sin( uTime * 23.0 + own * 0.7 ) ) * ( bend.z * 0.04 * aSway );
        #endif
      }
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`)
  }
}

/** The depth material for a swaying mesh's shadow, so the shadow sways with it. */
function swayingShadow(key: string) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  sway(m, `depth-${key}`)
  return m
}

// ------------------------------------------------------------ growing

/** A polyline, with points looked up by how far along it they are. */
class Poly {
  readonly len: number
  readonly pts: V3[]
  private readonly cum: number[] = [0]
  constructor(pts: V3[]) {
    this.pts = pts
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1] + pts[i].distanceTo(pts[i - 1]))
    this.len = this.cum[this.cum.length - 1]
  }
  at(t: number) {
    const s = clamp(t, 0, 1) * this.len
    let i = 1
    while (i < this.cum.length - 1 && this.cum[i] < s) i++
    const a = this.pts[i - 1]
    const b = this.pts[i]
    const f = (s - this.cum[i - 1]) / Math.max(1e-6, this.cum[i] - this.cum[i - 1])
    return { p: a.clone().lerp(b, f), d: b.clone().sub(a).normalize() }
  }
}

function smooth(pts: V3[], perMetre: number, least: number) {
  if (pts.length < 3) return pts
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
  return curve.getSpacedPoints(Math.max(least, Math.round(curve.getLength() * perMetre)))
}

type Grow = { rnd: Random; step: number; top: number; low: number; el?: [number, number]; drift: number; wiggle: number; up: number; blocked: (p: V3) => boolean }

/**
 * One branch's path. A main limb follows its designed elevation, arching from
 * steep to level as it goes; a finer branch carries on in its direction,
 * curving up, wandering a little. Near the crown's ceiling branches level
 * off; a branch that would run into the building or off the island stops.
 */
function path(start: V3, dir: V3, len: number, o: Grow) {
  const n = Math.max(2, Math.round(len / o.step))
  const p = start.clone()
  let d = dir.clone().normalize()
  const pts = [p.clone()]
  let az = Math.atan2(d.y, d.x) / DEG
  for (let i = 1; i <= n; i++) {
    const t = i / n
    let nd: V3
    if (o.el) {
      az += o.drift * o.step
      nd = d.clone().lerp(dirAzEl(az, lerp(o.el[0], o.el[1], t ** 0.8)), 0.45)
      nd.x += (o.rnd() - 0.5) * o.wiggle
      nd.y += (o.rnd() - 0.5) * o.wiggle
      nd.z += (o.rnd() - 0.5) * o.wiggle * 0.5
    } else {
      nd = d.clone()
      nd.z += o.up * o.step * lerp(0.4, 1.6, t)
      nd.x += (o.rnd() - 0.5) * o.wiggle
      nd.y += (o.rnd() - 0.5) * o.wiggle
      nd.z += (o.rnd() - 0.5) * o.wiggle * 0.6
    }
    if (p.z > o.top - 1.2) nd.z -= (p.z - (o.top - 1.2)) * 0.22
    if (p.z > o.top) break
    nd.normalize()
    const q = p.clone().addScaledVector(nd, o.step)
    if (q.z < o.low || o.blocked(q)) break
    p.copy(q)
    d = nd
    if (o.el) {
      let da = Math.atan2(d.y, d.x) / DEG - az
      da = ((da + 540) % 360) - 180
      az += da * 0.3
    }
    pts.push(p.clone())
  }
  return pts
}

/** Tapered tubes along paths, written into one geometry with each vertex's sway and tree. */
class Bark {
  private pos: number[] = []
  private nor: number[] = []
  private uv: number[] = []
  private swayW: number[] = []
  private trees: number[] = []
  private idx: number[] = []

  add(pts: V3[], radius: (t: number) => number, dist0: number, radial: number, tree: number, swayAt: (d: number) => number, opt: { twist?: number; ridge?: number; ellipse?: number } = {}) {
    const n = pts.length
    if (n < 2) return
    const T = pts.map((_, i) => pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize())
    const N = Math.abs(T[0].z) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP.clone()
    N.sub(T[0].clone().multiplyScalar(T[0].dot(N))).normalize()
    const cum = [0]
    for (let i = 1; i < n; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]))
    const L = cum[n - 1] || 1
    const base = this.pos.length / 3
    const B = new THREE.Vector3()
    const off = new THREE.Vector3()
    const nr = new THREE.Vector3()
    for (let i = 0; i < n; i++) {
      if (i > 0) N.sub(T[i].clone().multiplyScalar(T[i].dot(N))).normalize()
      B.crossVectors(T[i], N)
      const t = cum[i] / L
      const r = radius(t)
      const w = swayAt(dist0 + cum[i])
      const tw = (opt.twist ?? 0) * t
      for (let k = 0; k <= radial; k++) {
        const th = (k / radial) * TAU
        // Ridged bark near the foot of the trunk, an oval section, turned along its length.
        const ridge = opt.ridge ? 1 + opt.ridge * Math.sin(th * 5 + tw * 3) * (1 - t * 0.6) : 1
        const ex = Math.cos(th) * r * ridge
        const ey = Math.sin(th) * r * (opt.ellipse ?? 1) * ridge
        off.copy(N).multiplyScalar(Math.cos(tw) * ex - Math.sin(tw) * ey).addScaledVector(B, Math.sin(tw) * ex + Math.cos(tw) * ey)
        this.pos.push(pts[i].x + off.x, pts[i].y + off.y, pts[i].z + off.z)
        nr.copy(N).multiplyScalar(Math.cos(th + tw)).addScaledVector(B, Math.sin(th + tw)).normalize()
        this.nor.push(nr.x, nr.y, nr.z)
        this.uv.push(k / radial, (dist0 + cum[i]) * 0.9)
        this.swayW.push(w)
        this.trees.push(tree)
      }
    }
    for (let i = 0; i < n - 1; i++) {
      for (let k = 0; k < radial; k++) {
        const a = base + i * (radial + 1) + k
        const b = a + radial + 1
        this.idx.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
    // A cone closes the tip.
    const tip = pts[n - 1].clone().addScaledVector(T[n - 1], Math.max(radius(1) * 1.4, 0.004))
    const ti = this.pos.length / 3
    this.pos.push(tip.x, tip.y, tip.z)
    this.nor.push(T[n - 1].x, T[n - 1].y, T[n - 1].z)
    this.uv.push(0.5, (dist0 + L) * 0.9)
    this.swayW.push(swayAt(dist0 + L))
    this.trees.push(tree)
    const last = base + (n - 1) * (radial + 1)
    for (let k = 0; k < radial; k++) this.idx.push(last + k, last + k + 1, ti)
  }

  geometry() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('aSway', new THREE.Float32BufferAttribute(this.swayW, 1))
    g.setAttribute('aTree', new THREE.Float32BufferAttribute(this.trees, 1))
    g.setIndex(this.idx)
    g.computeBoundingSphere()
    return g
  }
}

/** Bark: vertical fissures and a few pale streaks, tinted by the bark's colour. */
function barkTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 256
  const g = c.getContext('2d')!
  let s = 9
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  g.fillStyle = '#FFFFFF'
  g.fillRect(0, 0, 128, 256)
  for (let i = 0; i < 46; i++) {
    const x = r() * 128
    const w = 2 + r() * 5
    const y = r() * 256
    const h = 30 + r() * 120
    g.fillStyle = `rgba(60,40,30,${0.12 + r() * 0.18})`
    g.fillRect(x, y, w, h)
    g.fillRect(x - 128, y, w, h)
  }
  for (let i = 0; i < 20; i++) {
    g.fillStyle = `rgba(255,240,225,${0.12 + r() * 0.12})`
    g.fillRect(r() * 128, r() * 256, 2, 10 + r() * 40)
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/**
 * A leaf: an oval one unit long from its stalk (at the origin) to its tip
 * along +z, its face towards +y, folded a little along the midrib.
 */
function leafGeometry() {
  const pos = [
    0, 0, 0, // stalk
    -0.24, 0.05, 0.32, 0, -0.02, 0.34, 0.24, 0.05, 0.32, // widest
    -0.18, 0.04, 0.66, 0, -0.02, 0.66, 0.18, 0.04, 0.66,
    0, 0, 1, // tip
  ]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex([0, 2, 3, 0, 1, 2, 2, 6, 3, 2, 5, 6, 2, 4, 5, 2, 1, 4, 5, 7, 6, 5, 4, 7])
  g.computeVertexNormals()
  return g
}

type Cluster = { pos: V3; axis: V3; rad: number; droop: boolean; tree: number; w: number }
type Crown = { centre: V3; reach: number; tree: number }

/** Copy per-instance sway and tree numbers onto an instanced geometry. */
function tagInstances(geo: THREE.BufferGeometry, swayW: number[], trees: number[]) {
  geo.setAttribute('aSway', new THREE.InstancedBufferAttribute(new Float32Array(swayW), 1))
  geo.setAttribute('aTree', new THREE.InstancedBufferAttribute(new Float32Array(trees), 1))
}

export type Frostable = { mesh: THREE.InstancedMesh; base: THREE.Color[]; amount: number }

/**
 * A grove of trees. `blocked` says where branches may not grow (the building,
 * the island's edge); `quality` below 1 grows fewer flowers and leaves, for
 * phones. Trees are numbered from `first`, so two groves shake apart.
 */
export class Grove {
  readonly group = new THREE.Group()
  readonly shedders: Shedder[] = []
  readonly frostables: Frostable[] = []
  /** Each tree's crown, for finding which tree a tap lands on. */
  private readonly crowns: Crown[] = []
  /** Each tree's shake: how long since the tap, and which way it was pushed. */
  private readonly shaking = new Map<number, { t: number; dx: number; dy: number }>()
  private readonly first: number
  /** The number after this grove's last tree, where another grove's trees can start. */
  readonly next: number

  constructor(rnd: Random, sites: TreeSite[], blocked: (x: number, y: number) => boolean, quality = 1, first = 0) {
    this.first = first
    this.next = first + sites.length
    const bark = new Bark()
    const clusters: Cluster[] = []
    // Clusters are kept apart, so light shows between them: a coarse grid finds near ones quickly.
    const grid = new Map<string, Cluster[]>()
    const cell = (v: number) => Math.floor(v / 1.4)
    const crowded = (p: V3, rad: number) => {
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
        for (const q of grid.get(`${cell(p.x) + a},${cell(p.y) + b},${cell(p.z) + c}`) ?? []) {
          if (q.pos.distanceTo(p) < 0.72 * (q.rad + rad) + 0.05) return true
        }
      }
      return false
    }

    sites.forEach((site, i) => {
      const ti = first + i
      const kind: TreeKind | 'poplar' = site.kind === 'green' && rnd() < 0.3 ? 'poplar' : site.kind
      const H = HABITS[kind]
      const scale = site.scale
      const base = new THREE.Vector3(site.x, site.y, -0.05)
      const lean = rnd() * 360
      const leanDir = new THREE.Vector3(Math.cos(lean * DEG), Math.sin(lean * DEG), 0)
      const perp = new THREE.Vector3(-leanDir.y, leanDir.x, 0)
      const tanL = Math.tan((4 + rnd() * 4) * DEG)
      const bend = (rnd() - 0.5) * 0.6
      const twist = (rnd() < 0.5 ? -1 : 1) * (1.1 + rnd() * 0.6)
      const fh = lerp(H.fork[0], H.fork[1], rnd()) * scale
      const top = lerp(H.top[0], H.top[1], rnd()) * scale
      const trunkPts = smooth([
        base.clone(),
        base.clone().add(new THREE.Vector3(0, 0, fh * 0.3)).addScaledVector(leanDir, fh * 0.3 * tanL).addScaledVector(perp, bend * 0.4),
        base.clone().add(new THREE.Vector3(0, 0, fh * 0.65)).addScaledVector(leanDir, fh * 0.65 * tanL).addScaledVector(perp, -bend * 0.25),
        base.clone().add(new THREE.Vector3(0, 0, fh)).addScaledVector(leanDir, fh * tanL * 1.25).addScaledVector(perp, bend * 0.15),
      ], 3, 8)
      const trunk = new Poly(trunkPts)
      const reach = fh + 8 * scale
      // Sway grows from nothing below the fork to full at the outermost twigs.
      const swayAt = (d: number) => clamp((d - fh * 0.75) / (reach - fh * 0.75), 0, 1) ** 1.5
      const rT = H.trunk * scale
      // Flared at the foot, tapering to the fork.
      const trunkR = (t: number) => rT * (1 + 0.6 * Math.exp((-t * fh) / 0.22) + 0.12 * Math.exp((-t * fh) / 0.8)) * lerp(1, 0.82, t)
      bark.add(trunkPts, trunkR, 0, 9, ti, swayAt, { twist, ridge: 0.07, ellipse: 0.86 })
      const fork = trunk.at(1)
      const axis = fork.p.clone()
      const tips: { p: V3; d: V3; dist: number }[] = []
      const stop = (p: V3) => blocked(p.x, p.y)

      const grow = (start: V3, dir: V3, len: number, r0: number, r1: number, lv: number, dist0: number, el?: [number, number]) => {
        const raw = path(start, dir, len, {
          rnd, step: (lv === 1 ? 0.4 : lv === 2 ? 0.34 : 0.28) * Math.min(1, scale * 1.4), top, low: (lv === 1 ? 1.6 : 2.2) * scale, el,
          drift: el ? (rnd() - 0.5) * 8 : 0, wiggle: lv === 1 ? 0.08 : 0.16, up: lv === 3 ? (rnd() < 0.3 ? -0.15 : 0.22) : 0.25, blocked: stop,
        })
        if (raw.length < 2) return
        const pts = lv <= 2 ? smooth(raw, lv === 1 ? 2.5 : 1.8, 4) : raw
        const poly = new Poly(pts)
        const radius = (t: number) => r1 + (r0 - r1) * (1 - t) ** 0.85
        bark.add(pts, radius, dist0, lv === 1 ? 7 : lv === 2 ? 4 : 3, ti, swayAt, lv === 1 ? { twist: twist * 0.5, ellipse: 0.9 } : {})
        if (lv >= 3) {
          const end = poly.at(1)
          tips.push({ p: end.p, d: end.d, dist: dist0 + poly.len })
          return
        }
        // Side branches set round the parent in a spiral (the golden angle), and two at the end.
        const kids: { t: number; angle: number; around: number; fork: boolean }[] = []
        let around = rnd() * TAU
        const sides = lv === 1 ? H.side : 3 + Math.floor(rnd() * 2)
        for (let i = 0; i < sides; i++) {
          const t = lv === 1 ? lerp(0.3, 0.88, (i + 0.5) / sides) + (rnd() - 0.5) * 0.08 : lerp(0.3, 0.85, (i + rnd()) / sides)
          kids.push({ t, angle: lerp(34, 58, rnd()), around, fork: false })
          around += 137.5 * DEG + (rnd() - 0.5) * 0.4
        }
        const fa = rnd() * TAU
        kids.push({ t: 1, angle: lerp(18, 30, rnd()), around: fa, fork: true }, { t: 1, angle: lerp(22, 36, rnd()), around: fa + Math.PI + (rnd() - 0.5) * 0.6, fork: true })
        for (const k of kids) {
          const at = poly.at(k.t)
          const pr = radius(k.t)
          const D = at.d
          const a = new THREE.Vector3().crossVectors(D, Math.abs(D.z) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP).normalize()
          const b = new THREE.Vector3().crossVectors(D, a).normalize()
          const side = a.multiplyScalar(Math.cos(k.around)).addScaledVector(b, Math.sin(k.around))
          const cd = D.clone().multiplyScalar(Math.cos(k.angle * DEG)).addScaledVector(side, Math.sin(k.angle * DEG))
          // Outward from the crown's middle, and a little up.
          const out = new THREE.Vector3(at.p.x - axis.x, at.p.y - axis.y, 0)
          if (out.lengthSq() > 0.01) out.normalize()
          cd.addScaledVector(out, lv === 1 ? 0.45 : 0.3).addScaledVector(UP, lv === 1 ? 0.25 : 0.18)
          if (cd.z < -0.25) cd.z = -0.25
          cd.normalize()
          const clen = lv === 1
            ? poly.len * lerp(0.45, 0.66, rnd()) * (1 - 0.3 * k.t) * (k.fork ? 1.1 : 1)
            : clamp(poly.len * lerp(0.5, 0.75, rnd()), 0.9, 2.4) * (k.fork ? 0.95 : 1) * scale
          const cr0 = Math.min(pr * (k.fork ? 0.78 : 0.62), pr * 0.85)
          // Start a touch inside the parent, so the joint is seamless.
          grow(at.p.clone().addScaledVector(at.d, k.fork ? -pr * 0.5 : 0), cd, clen, cr0, lv === 1 ? 0.035 : 0.016, lv + 1, dist0 + poly.len * k.t)
        }
      }
      // The main limbs, evenly round the fork with a little scatter.
      const turn0 = rnd() * 360
      for (let i = 0; i < H.limbs; i++) {
        const az = turn0 + (i * 360) / H.limbs + (rnd() - 0.5) * 30
        const el: [number, number] = [lerp(H.el[0][0], H.el[0][1], rnd()), lerp(H.el[1][0], H.el[1][1], rnd())]
        const len = lerp(H.limb[0], H.limb[1], rnd()) * scale
        grow(fork.p.clone().addScaledVector(fork.d, -rT * 0.6), dirAzEl(az, el[0]), len, trunkR(1) * lerp(0.55, 0.75, rnd()), 0.05, 1, fh, el)
      }

      // Clusters at the twig tips; some hang down. Kept apart, so the crown has gaps.
      const mine: Cluster[] = []
      for (const tip of tips) {
        if (rnd() > 0.95) continue
        const droop = rnd() < H.droop
        const rad = lerp(H.cluster[0], H.cluster[1], rnd() ** 1.3) * scale
        const flat = new THREE.Vector3(tip.d.x, tip.d.y, 0).normalize()
        const dir = droop ? flat.multiplyScalar(0.45).add(new THREE.Vector3(0, 0, -1)).normalize() : tip.d.clone().add(new THREE.Vector3(0, 0, 0.9)).normalize()
        const pos = tip.p.clone().addScaledVector(dir, rad * 0.85)
        if (pos.z < 2.2 * scale || blocked(pos.x, pos.y) || crowded(pos, rad)) continue
        const c: Cluster = { pos, axis: dir, rad, droop, tree: ti, w: swayAt(tip.dist + rad) }
        const key = `${cell(pos.x)},${cell(pos.y)},${cell(pos.z)}`
        grid.set(key, [...(grid.get(key) ?? []), c])
        mine.push(c)
      }
      clusters.push(...mine)
      const centre = new THREE.Vector3()
      for (const c of mine) centre.add(c.pos)
      centre.divideScalar(Math.max(1, mine.length))
      const far = mine.reduce((m, c) => Math.max(m, c.pos.distanceTo(centre) + c.rad), 1)
      const spread = mine.reduce((s, c) => s + Math.hypot(c.pos.x - centre.x, c.pos.y - centre.y), 0) / Math.max(1, mine.length)
      this.crowns.push({ centre, reach: far, tree: ti })
      const sheds = SHEDDING[site.kind]
      const spots = mine.map((c) => ({ x: c.pos.x, y: c.pos.y, z: c.pos.z, r: c.rad }))
      if (sheds && mine.length) this.shedders.push({ x: centre.x, y: centre.y, z: centre.z, r: Math.max(1.6, spread), ...sheds, tree: ti, spots })
    })

    // The bark, one mesh.
    const barkGeo = bark.geometry()
    const barkMat = toon('#5A4334', { map: barkTexture() })
    sway(barkMat, 'bark')
    const barkMesh = new THREE.Mesh(barkGeo, barkMat)
    barkMesh.castShadow = true
    barkMesh.receiveShadow = true
    barkMesh.customDepthMaterial = swayingShadow('bark')
    this.group.add(barkMesh)

    // No balls inside the clusters: a ball shows through the flowers or leaves as soon as you
    // look closely. Each cluster is flowers or leaves all through, darker towards its middle.
    const kindOf = (tree: number) => sites[tree - first].kind
    // Flowers through each flowering cluster, and leaves through each leafy one.
    const flowerData: { m: THREE.Matrix4; c: THREE.Color; w: number; tree: number }[] = []
    const openData: typeof flowerData = []
    const leafData: { m: THREE.Matrix4; c: THREE.Color; w: number; tree: number }[] = []
    for (const c of clusters) {
      const H = HABITS[kindOf(c.tree)]
      const qa = new THREE.Quaternion().setFromUnitVectors(UP, c.axis)
      const point = (spreadOut: number) => {
        // A point on the cluster's elongated ball, wider at the base for upright clusters.
        const u = rnd() * 2 - 1
        const th = rnd() * TAU
        const rr = Math.sqrt(1 - u * u)
        const taper = c.droop ? 1 - 0.25 * Math.max(0, -u) : 1 - 0.3 * Math.max(0, u)
        const local = new THREE.Vector3(Math.cos(th) * rr * taper, Math.sin(th) * rr * taper, u * (c.droop ? 1.45 : 1.25)).multiplyScalar(c.rad * lerp(spreadOut, 1, Math.sqrt(rnd())))
        return local.applyQuaternion(qa)
      }
      if (H.crown.flowers) {
        const light = new THREE.Color(H.crown.flowers[2])
        const deep = new THREE.Color(H.crown.core[0])
        const pale = new THREE.Color(H.crown.pale ?? H.crown.flowers[2])
        const sizeT = clamp((c.rad - H.cluster[0]) / (H.cluster[1] - H.cluster[0]), 0, 1)
        // On a leafy tree that flowers (the pohutukawa), a few flowers crown the top of each cluster;
        // on a flowering tree the cluster is flowers all through, packed enough to read as a mass.
        const n = Math.round((H.crown.leaves ? 7 : lerp(26, 38, sizeT)) * quality)
        const open = H.crown.bloom === 'open'
        for (let k = 0; k < n; k++) {
          const off = point(H.crown.leaves ? 0.55 : 0.2)
          if (H.crown.leaves && off.z < 0) off.z = -off.z
          const depth = off.length() / (c.rad * 1.2)
          const out = off.clone().normalize()
          const len = lerp(0.3, 0.42, rnd()) * (H.crown.leaves ? 0.9 : 1) * Math.min(1, c.rad / H.cluster[0])
          // Lighter where it faces the sky, deeper inside the cluster and below it.
          const cc = new THREE.Color(H.crown.flowers[Math.floor(rnd() * 2)]).lerp(light, rnd() * 0.7 + 0.15)
          if (out.z > 0.35) cc.lerp(pale, (out.z - 0.35) * 0.9 * clamp(depth * 1.3, 0, 1))
          cc.lerp(deep, clamp(0.85 - depth, 0, 0.6) + clamp(-out.z * 0.4, 0, 0.3))
          if (open) {
            // An open blossom faces out and up, wherever it is on the cluster.
            const face = out.clone().multiplyScalar(0.8).addScaledVector(UP, 0.5).add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.6)).normalize()
            const fq = new THREE.Quaternion().setFromUnitVectors(UP, face).multiply(new THREE.Quaternion().setFromAxisAngle(UP, rnd() * TAU))
            const size = len * 1.2
            openData.push({ m: new THREE.Matrix4().compose(c.pos.clone().add(off), fq, new THREE.Vector3(size, size, size)), c: cc, w: c.w, tree: c.tree })
          } else {
            const fdir = out.clone().addScaledVector(UP, -0.4).normalize()
            const fq = new THREE.Quaternion().setFromUnitVectors(UP, fdir).multiply(new THREE.Quaternion().setFromAxisAngle(UP, rnd() * TAU))
            const at = c.pos.clone().add(off).addScaledVector(fdir, -len * 0.45)
            flowerData.push({ m: new THREE.Matrix4().compose(at, fq, new THREE.Vector3(len, len, len)), c: cc, w: c.w, tree: c.tree })
          }
        }
      }
      if (H.crown.leaves) {
        // Many small leaves through the cluster, most near its surface, each lying across it
        // (face up and out, pointing along it) as real leaves do, never sticking straight out.
        const sizeT = clamp((c.rad - H.cluster[0]) / (H.cluster[1] - H.cluster[0]), 0, 1)
        const n = Math.round(lerp(70, 100, sizeT) * quality)
        const inner = new THREE.Color(H.crown.core[0])
        for (let k = 0; k < n; k++) {
          const off = point(0.15)
          const depth = off.length() / (c.rad * 1.2)
          const out = off.clone().normalize()
          const face = out.clone().multiplyScalar(0.55).addScaledVector(UP, 0.75).add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.7)).normalize()
          const along = out.clone().add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.6))
          along.addScaledVector(face, -along.dot(face)).normalize()
          const side = new THREE.Vector3().crossVectors(face, along)
          const len = lerp(0.36, 0.52, rnd()) * Math.min(1, c.rad / H.cluster[0])
          const at = c.pos.clone().add(off).addScaledVector(along, -len * 0.45)
          const m = new THREE.Matrix4().makeBasis(side, face, along).scale(new THREE.Vector3(len, len, len)).setPosition(at)
          // Lighter where it faces the sky, darker deep inside and underneath.
          const cc = new THREE.Color(H.crown.leaves[Math.floor(rnd() * H.crown.leaves.length)])
          if (out.z > 0.3) cc.lerp(new THREE.Color('#FFFFFF'), 0.1 * out.z)
          cc.lerp(inner, clamp(0.75 - depth, 0, 0.5) + clamp(-out.z * 0.4, 0, 0.35))
          leafData.push({ m, c: cc, w: c.w, tree: c.tree })
        }
      }
    }
    const scatter = (data: typeof flowerData, geo: THREE.BufferGeometry, mat: THREE.Material, amount: number, shadow?: string) => {
      if (!data.length) return
      const mesh = new THREE.InstancedMesh(geo, mat, data.length)
      data.forEach((d, i) => {
        mesh.setMatrixAt(i, d.m)
        mesh.setColorAt(i, d.c)
      })
      tagInstances(geo, data.map((d) => d.w), data.map((d) => d.tree))
      mesh.receiveShadow = true
      if (shadow) {
        mesh.castShadow = true
        mesh.customDepthMaterial = swayingShadow(shadow)
      }
      this.group.add(mesh)
      this.frostables.push({ mesh, base: data.map((d) => d.c), amount })
    }
    const flowerMat = toon('#FFFFFF', { vertexColors: true, side: THREE.DoubleSide })
    sway(flowerMat, 'flower')
    scatter(flowerData, UNIT.bell.clone(), flowerMat, 0.55, 'flower')
    const openMat = toon('#FFFFFF', { vertexColors: true, side: THREE.DoubleSide })
    sway(openMat, 'open')
    scatter(openData, UNIT.bloom.clone(), openMat, 0.55, 'open')
    const leafMat = toon('#FFFFFF', { side: THREE.DoubleSide })
    sway(leafMat, 'leaf')
    scatter(leafData, leafGeometry(), leafMat, 0.8, 'leaf')
  }

  /** The tree whose crown a ray (in the island's frame) meets first, and where. */
  pick(ray: THREE.Ray): { tree: number; point: V3 } | null {
    let best: { tree: number; point: V3; d: number } | null = null
    const sphere = new THREE.Sphere()
    const hit = new THREE.Vector3()
    for (const c of this.crowns) {
      sphere.set(c.centre, c.reach * 0.85)
      if (!ray.intersectSphere(sphere, hit)) continue
      const d = hit.distanceTo(ray.origin)
      if (!best || d < best.d) best = { tree: c.tree, point: hit.clone(), d }
    }
    return best
  }

  /** Shake a tree, tapped at `at`: its crown is pushed away from the tap, then springs back and forth. */
  shake(tree: number, at: V3) {
    const c = this.crowns[tree - this.first]
    let dx = c.centre.x - at.x
    let dy = c.centre.y - at.y
    const len = Math.hypot(dx, dy)
    if (len < 0.3) [dx, dy] = [1, 0]
    else [dx, dy] = [dx / len, dy / len]
    this.shaking.set(tree, { t: 0, dx, dy })
  }

  /**
   * Move each shaken tree's bend on: a small damped swing at about one and a half
   * times a second, with a smaller sideways swing so the crown circles a
   * little, fading within two seconds; the leaves' rustle fades a
   * little more slowly.
   */
  update(dt: number) {
    for (const [tree, s] of this.shaking) {
      s.t += dt
      const slot = bends.value[tree % SHAKING_TREES]
      if (s.t > 2.5) {
        slot.set(0, 0, 0)
        this.shaking.delete(tree)
        continue
      }
      // Restrained: the twig tips move a hand's breadth or two, and the falling blossom does the rest.
      const fade = Math.exp(-s.t / 0.6)
      const main = Math.sin(TAU * 1.6 * s.t) * 0.22 * fade
      const across = Math.sin(TAU * 2.2 * s.t + 1) * 0.06 * fade
      slot.set(s.dx * main - s.dy * across, s.dy * main + s.dx * across, Math.exp(-s.t / 0.8))
    }
  }

  shedderOf(tree: number) {
    return this.shedders.find((s) => s.tree === tree) ?? null
  }

}
