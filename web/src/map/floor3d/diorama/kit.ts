// Shared building blocks for the diorama: polygon geometry, instanced parts,
// seeded randomness, canvas textures and fading.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { XY } from '../frame'
import { band } from '../scene'
import type { RGB } from './atmosphere'
import type { Part } from './furniture'

// ------------------------------------------------------------ geometry helpers

export const vec = ([x, y]: XY) => new THREE.Vector2(x, y)
export const open = (ring: XY[]) => (ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.slice(0, -1) : ring)

export function shapeOf([outer, ...holes]: XY[][]) {
  const shape = new THREE.Shape(open(outer).map(vec))
  shape.holes = holes.map((h) => new THREE.Path(open(h).map(vec)))
  return shape
}

/** Polygons raised from `z` to `z + depth`, with an optional rounded edge. */
export function extrude(polys: XY[][][], depth: number, z: number, bevel = 0) {
  const geo = new THREE.ExtrudeGeometry(polys.map(shapeOf), {
    depth: Math.max(0.01, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6,
  })
  geo.translate(0, 0, z + bevel)
  return geo
}

/** A band `t` metres wide along each ring: one polygon (with a hole) per ring. */
export const bands = (rings: XY[][], t: number): XY[][][] => rings.flatMap((ring) => {
  const shape = band(ring, t)
  return shape ? [shape] : []
})

export function roundedRect(cx: number, cy: number, hx: number, hy: number, r: number) {
  const s = new THREE.Shape()
  s.moveTo(cx - hx + r, cy - hy)
  s.lineTo(cx + hx - r, cy - hy)
  s.quadraticCurveTo(cx + hx, cy - hy, cx + hx, cy - hy + r)
  s.lineTo(cx + hx, cy + hy - r)
  s.quadraticCurveTo(cx + hx, cy + hy, cx + hx - r, cy + hy)
  s.lineTo(cx - hx + r, cy + hy)
  s.quadraticCurveTo(cx - hx, cy + hy, cx - hx, cy + hy - r)
  s.lineTo(cx - hx, cy - hy + r)
  s.quadraticCurveTo(cx - hx, cy - hy, cx - hx + r, cy - hy)
  return s
}

export const std = (colour: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color: colour, roughness: 0.85, metalness: 0, ...extra })

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, shadows = true) {
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = shadows
  m.receiveShadow = true
  return m
}

/** A soft, slightly lumpy ball, so leafy clumps read as foliage rather than marbles. */
function lumpy() {
  const g = new THREE.SphereGeometry(0.5, 12, 9)
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize()
    // A bump that depends only on direction, so the sphere's seam stays closed.
    const bump = 1 + 0.08 * Math.sin(v.x * 7.1 + v.y * 3.3) * Math.cos(v.y * 5.7 - v.z * 4.1) + 0.05 * Math.sin(v.z * 11 + v.x * 6)
    v.multiplyScalar(0.5 * bump)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

/** A petal, one unit long, cupped so it catches the light differently as it turns. */
function petal() {
  const g = new THREE.CircleGeometry(0.5, 10)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i) * 0.62
    // Narrower at the base (x < 0), and curled up along its length and across.
    const narrow = 1 - 0.35 * Math.max(0, -x * 2)
    p.setXYZ(i, x, y * narrow, 0.28 * x * x + 0.5 * y * y)
  }
  g.computeVertexNormals()
  return g
}

/**
 * A blossom facing up: five rounded petals round a slightly sunken centre,
 * one unit across. Twenty rim points make the lobes: a notch, a shoulder, the
 * tip and a shoulder for each petal. The centre is darker, from its vertex
 * colour, so each blossom reads as a flower and not a dot.
 */
function bloom() {
  const pos: number[] = [0, 0, -0.04]
  const col: number[] = [0.62, 0.58, 0.72]
  for (let k = 0; k < 20; k++) {
    const a = ((k - 0.5) / 20) * Math.PI * 2
    const r = [0.26, 0.44, 0.5, 0.44][k % 4]
    const z = [0.02, 0.07, 0.1, 0.07][k % 4]
    pos.push(Math.cos(a) * r, Math.sin(a) * r, z)
    col.push(1, 1, 1)
  }
  const idx: number[] = []
  for (let k = 0; k < 20; k++) idx.push(0, 1 + k, 1 + ((k + 1) % 20))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/**
 * A trumpet flower along +z, its base at the origin, one unit long: a slim
 * calyx, a throat, and a mouth of five rounded lobes (twenty rim points: a
 * notch, a shoulder, the tip and a shoulder for each). The tube is paler than
 * the mouth, from its vertex colours. 45 triangles.
 */
function trumpet() {
  const rings = [
    { n: 5, z: () => 0, r: () => 0.07, c: [0.9, 0.9, 0.95] },
    { n: 10, z: () => 0.56, r: () => 0.16, c: [1, 1, 1] },
    { n: 20, z: (k: number) => [0.985, 0.93, 0.9, 0.93][k % 4], r: (k: number) => [0.3, 0.47, 0.53, 0.47][k % 4], c: [0.8, 0.79, 0.84] },
  ]
  const pos: number[] = []
  const col: number[] = []
  const idx: number[] = []
  const start: number[] = []
  for (const ring of rings) {
    start.push(pos.length / 3)
    // The lobes' tips sit between the throat's points.
    const offset = ring.n === 20 ? -0.5 : 0
    for (let k = 0; k < ring.n; k++) {
      const a = ((k + offset) / ring.n) * Math.PI * 2
      pos.push(Math.cos(a) * ring.r(k), Math.sin(a) * ring.r(k), ring.z(k))
      col.push(...ring.c)
    }
  }
  for (let j = 0; j < rings.length - 1; j++) {
    const n = rings[j].n
    const A = start[j]
    const B = start[j + 1]
    for (let i = 0; i < n; i++) {
      const a0 = A + i
      const a1 = A + ((i + 1) % n)
      const b0 = B + 2 * i
      const b1 = B + 2 * i + 1
      const b2 = B + ((2 * i + 2) % (2 * n))
      idx.push(a0, b0, b1, a0, b1, a1, a1, b1, b2)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/**
 * A small trumpet for flowers on the tree, where hundreds hang together and
 * each is only a few pixels: a calyx and a five-lobed mouth, 15 triangles
 * instead of the full trumpet's 45. The mouth is darker than the tube.
 */
function bell() {
  const pos: number[] = []
  const col: number[] = []
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2
    pos.push(Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0)
    col.push(0.92, 0.92, 0.96)
  }
  for (let k = 0; k < 10; k++) {
    // Lobe tips between the calyx points, notches in line with them.
    const a = ((k - 0.5) / 10) * Math.PI * 2
    const tip = k % 2 === 1
    pos.push(Math.cos(a) * (tip ? 0.52 : 0.34), Math.sin(a) * (tip ? 0.52 : 0.34), tip ? 0.92 : 0.98)
    col.push(0.8, 0.79, 0.84)
  }
  const idx: number[] = []
  for (let i = 0; i < 5; i++) {
    const a0 = i
    const a1 = (i + 1) % 5
    const b0 = 5 + 2 * i
    const b1 = 5 + 2 * i + 1
    const b2 = 5 + ((2 * i + 2) % 10)
    idx.push(a0, b0, b1, a0, b1, a1, a1, b1, b2)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export const UNIT = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 18).rotateX(Math.PI / 2),
  leaf: lumpy(),
  // Three open sides: the cheapest blade that still looks solid from every angle.
  blade: new THREE.ConeGeometry(0.5, 1, 3, 1, true).rotateX(Math.PI / 2),
  petal: petal(),
  bloom: bloom(),
  trumpet: trumpet(),
  bell: bell(),
  rock: new THREE.IcosahedronGeometry(0.5, 0),
  blob: new THREE.PlaneGeometry(1, 1),
}

/**
 * A cel-shading ramp: the shaded side, a thin band where light turns to shade,
 * and the lit side. Toon materials with it give leaves and stone the crisp,
 * hand-painted light of an illustrated model, rather than a plastic sheen.
 */
function ramp() {
  const data = new Uint8Array([122, 122, 122, 122, 172, 220, 255, 255, 255, 255])
  const t = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat)
  t.minFilter = THREE.NearestFilter
  t.magFilter = THREE.NearestFilter
  t.generateMipmaps = false
  t.needsUpdate = true
  return t
}
const RAMP = ramp()

export const toon = (colour: string, extra: THREE.MeshToonMaterialParameters = {}) =>
  new THREE.MeshToonMaterial({ color: colour, gradientMap: RAMP, ...extra })

export const tmp = { q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(), m: new THREE.Matrix4(), c: new THREE.Color() }

/** All parts of one shape as a single instanced mesh: one draw call however many chairs there are. */
export function instanced(parts: Part[], shape: Part['shape'], mat: THREE.Material, zBase = 0, tilt = 0) {
  const list = parts.filter((p) => p.shape === shape)
  if (list.length === 0) return null
  const m = new THREE.InstancedMesh(UNIT[shape], mat, list.length)
  list.forEach((p, i) => {
    tmp.q.setFromEuler(tmp.e.set(p.tilt ?? tilt, 0, p.rot, 'ZXY'))
    tmp.m.compose(tmp.p.set(p.x, p.y, zBase + p.z), tmp.q, tmp.s.set(p.sx, p.sy, p.sz))
    m.setMatrixAt(i, tmp.m)
    m.setColorAt(i, tmp.c.set(p.colour))
  })
  m.castShadow = true
  m.receiveShadow = true
  return m
}

/** A small seeded random number generator, so each building's island looks the same every visit. */
export function random(seedText: string) {
  let seed = [...seedText].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261)
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ------------------------------------------------------------ textures

/** The building's name on a signboard, in the app's own type. */
export function signTexture(name: string, code: string, accent = '#1F7A4E') {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#FEFDF8'
  g.fillRect(0, 0, 1024, 256)
  g.fillStyle = accent
  g.fillRect(0, 0, 18, 256)
  g.fillStyle = '#351942'
  let size = 72
  g.font = `800 ${size}px Nunito, ui-rounded, system-ui, sans-serif`
  while (g.measureText(name).width > 930 && size > 34) {
    size -= 2
    g.font = `800 ${size}px Nunito, ui-rounded, system-ui, sans-serif`
  }
  g.fillText(name, 52, 128)
  g.fillStyle = '#6B5B5B'
  g.font = '700 44px Nunito, ui-rounded, system-ui, sans-serif'
  g.fillText(`Building ${code}`, 52, 200)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Small leaves in light and shade, wrapped round each leafy ball and tinted by its colour. */
export function leafTexture() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')!
  const rnd = random('leaves')
  g.fillStyle = '#E4E4E4'
  g.fillRect(0, 0, 256, 256)
  for (let k = 0; k < 1400; k++) {
    const v = 150 + Math.floor(rnd() * 105)
    g.fillStyle = `rgb(${v},${v},${v})`
    g.beginPath()
    g.ellipse(rnd() * 256, rnd() * 256, 2 + rnd() * 3.5, 1 + rnd() * 1.6, rnd() * Math.PI, 0, Math.PI * 2)
    g.fill()
  }
  // A few bright leaves catching the light.
  for (let k = 0; k < 220; k++) {
    g.fillStyle = 'rgba(255,255,255,0.9)'
    g.beginPath()
    g.ellipse(rnd() * 256, rnd() * 256, 1.5 + rnd() * 2, 0.8 + rnd(), rnd() * Math.PI, 0, Math.PI * 2)
    g.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  t.repeat.set(3, 2)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/**
 * Soft shadows lying on the ground: under trees, benches and lamps, and along
 * the foot of the building. They ground things the way the sun's shadows
 * alone do not, above all under cloud. The colour is a deep violet ink, not
 * black, so shade reads as cool colour, as in a painting.
 */
export const SHADE_INK = '#2B2240'

function shadeTexture(draw: (g: CanvasRenderingContext2D, size: number) => void, w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  draw(g, w)
  return new THREE.CanvasTexture(c)
}

/** A round soft shadow, darkest in the middle. */
const BLOB = shadeTexture((g, s) => {
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
  // Eased to nothing at the rim, so it never shows as a disc.
  for (const [at, a] of [[0, 1], [0.2, 0.9], [0.4, 0.6], [0.6, 0.3], [0.8, 0.09], [1, 0]]) grad.addColorStop(at, `rgba(255,255,255,${a})`)
  g.fillStyle = grad
  g.fillRect(0, 0, s, s)
}, 128, 128)

/** A strip that is dark along one edge and fades across, for the foot of a wall. */
const FADE = shadeTexture((g) => {
  const grad = g.createLinearGradient(0, 0, 0, 64)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.35, 'rgba(255,255,255,0.45)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 4, 64)
}, 4, 64)

/** Ground shadows of the two kinds, at `opacity`; their geometry sits just above the surface. */
export function shadeMaterial(kind: 'blob' | 'fade', opacity: number) {
  return new THREE.MeshBasicMaterial({
    color: SHADE_INK, alphaMap: kind === 'blob' ? BLOB : FADE, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  })
}

/**
 * A strip `width` metres wide on the outside of a ring, its texture's dark
 * edge against the ring: the shadow where a wall meets the ground.
 */
export function contactStrip(ring: XY[], width: number, z: number) {
  const pts = open(ring)
  const n = pts.length
  if (n < 3) return null
  let area = 0
  for (let i = 0; i < n; i++) area += pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1]
  // The outside of an anticlockwise ring is on the right of each wall.
  const side = area > 0 ? 1 : -1
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  pts.forEach((p, i) => {
    const a = pts[(i - 1 + n) % n]
    const b = pts[(i + 1) % n]
    const n1 = normalOf(a, p, side)
    const n2 = normalOf(p, b, side)
    const sum = Math.hypot(n1[0] + n2[0], n1[1] + n2[1])
    const m: XY = sum < 1e-6 ? n1 : [(n1[0] + n2[0]) / sum, (n1[1] + n2[1]) / sum]
    // Mitred, but no further out than twice the width at a sharp corner.
    const len = Math.min(width / Math.max(m[0] * n1[0] + m[1] * n1[1], 1e-6), 2 * width)
    pos.push(p[0], p[1], z, p[0] + m[0] * len, p[1] + m[1] * len, z)
    uv.push(0, 0, 0, 1)
  })
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    idx.push(2 * i, 2 * i + 1, 2 * j, 2 * j, 2 * i + 1, 2 * j + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function normalOf(a: XY, b: XY, side: number): XY {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  return [((b[1] - a[1]) / len) * side, (-(b[0] - a[0]) / len) * side]
}

/**
 * A painted world for glass and metal to reflect: a soft sky with bands of
 * cloud, a horizon of trees in the island's own colours and pale buildings,
 * and warm ground below. Panoramic (equirectangular), y up as three.js
 * expects; the diorama turns it to stand on its z-up island.
 */
export function reflectionTexture(trees: string[]) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const g = c.getContext('2d')!
  const rnd = random('reflection')
  const sky = g.createLinearGradient(0, 0, 0, 256)
  sky.addColorStop(0, '#9FB6D8')
  sky.addColorStop(0.6, '#D8E0EE')
  sky.addColorStop(1, '#F5EFE6')
  g.fillStyle = sky
  g.fillRect(0, 0, 1024, 256)
  g.fillStyle = 'rgba(255,255,255,0.85)'
  for (let i = 0; i < 14; i++) {
    g.beginPath()
    g.ellipse(rnd() * 1024, 60 + rnd() * 120, 60 + rnd() * 90, 10 + rnd() * 14, 0, 0, Math.PI * 2)
    g.fill()
  }
  for (let i = 0; i < 12; i++) {
    g.fillStyle = i % 2 ? '#EFE6D6' : '#D9CDBB'
    g.fillRect(rnd() * 1024, 196 + rnd() * 30, 40 + rnd() * 50, 80)
  }
  for (let i = 0; i < 44; i++) {
    g.fillStyle = trees[i % trees.length]
    g.beginPath()
    g.ellipse(rnd() * 1024, 232 + rnd() * 28, 30 + rnd() * 60, 22 + rnd() * 28, 0, 0, Math.PI * 2)
    g.fill()
  }
  const ground = g.createLinearGradient(0, 256, 0, 512)
  ground.addColorStop(0, '#B7AA98')
  ground.addColorStop(1, '#5D5560')
  g.fillStyle = ground
  g.fillRect(0, 268, 1024, 244)
  const t = new THREE.CanvasTexture(c)
  t.mapping = THREE.EquirectangularReflectionMapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** A pattern drawn on a small canvas that repeats every `w` by `h` metres. White takes the material's colour. */
function pattern(w: number, h: number, draw: (g: CanvasRenderingContext2D, px: number) => void) {
  const px = 64
  const c = document.createElement('canvas')
  c.width = Math.round(w * px)
  c.height = Math.round(h * px)
  const g = c.getContext('2d')!
  g.fillStyle = '#FFFFFF'
  g.fillRect(0, 0, c.width, c.height)
  draw(g, px)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(1 / w, 1 / h)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Courses of brick, larger than life so they read on a model. */
export const brickTexture = () => pattern(1.6, 1.2, (g, px) => {
  const tones = ['#FFFFFF', '#F1E4DF', '#FBF3F0', '#E6D3CC', '#F7EBE6', '#EDDDD6', '#FFFFFF', '#F3E7E2']
  for (let row = 0; row < 4; row++) for (let k = -1; k < 2; k++) {
    g.fillStyle = tones[(row * 2 + ((k + 2) % 2)) % tones.length]
    g.fillRect((k + (row % 2) / 2) * 0.8 * px + 2, row * 0.3 * px + 2, 0.8 * px - 4, 0.3 * px - 4)
  }
  g.globalCompositeOperation = 'destination-over'
  g.fillStyle = '#D9C6BD'
  g.fillRect(0, 0, 1.6 * px, 1.2 * px)
})

/** Upright boards. */
export const boardTexture = () => pattern(1.2, 0.5, (g, px) => {
  const tones = ['#FFFFFF', '#F2E8DE', '#FAF4EE', '#EADCCD']
  tones.forEach((tone, k) => {
    g.fillStyle = tone
    g.fillRect(k * 0.3 * px, 0, 0.3 * px, 0.5 * px)
    g.fillStyle = '#C3AD98'
    g.fillRect(k * 0.3 * px, 0, 2, 0.5 * px)
  })
})

/** Rough-faced white stone in courses, each block a slightly different white. */
export const stoneTexture = () => pattern(3.6, 1.6, (g, px) => {
  const rnd = random('stone')
  const tones = ['#FFFFFF', '#F3F3F2', '#FAFAFA', '#E9E9E8', '#F7F7F6']
  const courses = [[0.9, 0.6, 1.1, 0.4, 0.6], [0.5, 1, 0.7, 0.9, 0.5], [1.1, 0.5, 0.6, 0.8, 0.6], [0.6, 0.8, 0.5, 1, 0.7]]
  g.fillStyle = '#BDBCBA'
  g.fillRect(0, 0, 3.6 * px, 1.6 * px)
  courses.forEach((course, row) => {
    let x = 0
    for (const w of course) {
      g.fillStyle = tones[Math.floor(rnd() * tones.length)]
      g.fillRect(x * px, row * 0.4 * px, w * px - 1.5, 0.4 * px - 1.5)
      // Chips in the rough face.
      for (let k = 0; k < 5; k++) {
        g.fillStyle = rnd() < 0.5 ? 'rgba(120, 112, 100, 0.14)' : 'rgba(255, 255, 255, 0.7)'
        g.fillRect((x + rnd() * w * 0.8) * px, (row + 0.1 + rnd() * 0.6) * 0.4 * px, (0.05 + rnd() * 0.15) * px, 0.05 * px)
      }
      x += w
    }
  })
})

/** A white clock face reading ten past ten, as clocks in pictures do. */
export function clockTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#FFFFFF'
  g.fillRect(0, 0, 256, 256)
  g.translate(128, 128)
  g.strokeStyle = '#33373D'
  g.lineWidth = 7
  g.beginPath()
  g.arc(0, 0, 118, 0, Math.PI * 2)
  g.stroke()
  /** A hand or a mark `turn` of the way round, between two distances from the middle. */
  const line = (turn: number, from: number, to: number, width: number) => {
    const a = turn * Math.PI * 2
    g.lineWidth = width
    g.beginPath()
    g.moveTo(Math.sin(a) * from, -Math.cos(a) * from)
    g.lineTo(Math.sin(a) * to, -Math.cos(a) * to)
    g.stroke()
  }
  for (let hour = 0; hour < 12; hour++) line(hour / 12, 84, 106, hour % 3 === 0 ? 14 : 8)
  line(10 / 60, -14, 92, 10)
  line((10 + 1 / 6) / 12, -12, 60, 14)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Rows of tiles or sheets across a pitched roof. */
export const courseTexture = () => pattern(1, 0.6, (g, px) => {
  g.fillStyle = '#D8D2CE'
  g.fillRect(0, 0.52 * px, px, 0.08 * px)
})

export function flakeTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.5, 'rgba(255,255,255,0.8)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

// ------------------------------------------------------------ opacity

/**
 * Writes depth only, exactly where the surface is: the faded colour pass then
 * draws at equal depth, and glass in the same plane is kept out, as it is
 * when the surface is solid. Pushing this depth back even slightly lets that
 * glass through, and the building changes colour the moment it turns solid.
 */
const DEPTH_ONLY = new THREE.MeshBasicMaterial({ colorWrite: false })

/** A depth-only copy of a mesh, shown while the mesh's material is see-through. */
export type Twin = { twin: THREE.Mesh; material: THREE.Material }

/**
 * Give every mesh under `root` whose material passes `include` a depth-only
 * twin. A see-through material does not write depth, so its far surfaces can
 * paint over its near ones; the twin fills the depth first, after the opaque
 * scene, so a faded object shows only its front surfaces, like the solid
 * object it fades into, and nothing jumps when it turns solid again.
 */
export function depthTwins(root: THREE.Object3D, include: (m: THREE.Material) => boolean): Twin[] {
  const sources: THREE.Mesh[] = []
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.isMesh && !Array.isArray(m.material) && include(m.material)) sources.push(m)
  })
  return sources.map((src) => {
    const instanced = src as THREE.InstancedMesh
    let twin: THREE.Mesh
    if (instanced.isInstancedMesh) {
      const copy = new THREE.InstancedMesh(src.geometry, DEPTH_ONLY, instanced.count)
      copy.instanceMatrix = instanced.instanceMatrix
      twin = copy
    } else {
      twin = new THREE.Mesh(src.geometry, DEPTH_ONLY)
    }
    // After the opaque scene, before the see-through one.
    twin.renderOrder = 1
    twin.visible = false
    twin.frustumCulled = src.frustumCulled
    src.add(twin)
    return { twin, material: src.material as THREE.Material }
  })
}

/** Show each twin only while its mesh's material is faded. */
export function showTwins(twins: Twin[]) {
  for (const { twin, material } of twins) twin.visible = material.transparent && material.visible
}

export function fade(m: THREE.Material, opacity: number) {
  const see = opacity < 0.999
  if (m.transparent !== see) {
    m.transparent = see
    m.needsUpdate = true
  }
  m.opacity = opacity
  m.depthWrite = !see
  m.visible = opacity > 0.005
}

export const colourOf = (rgb: RGB, target = new THREE.Color()) => target.setRGB(rgb[0], rgb[1], rgb[2], THREE.SRGBColorSpace)

export function mergeAll(geos: THREE.BufferGeometry[]) {
  const merged = mergeGeometries(geos, false)
  for (const g of geos) g.dispose()
  return merged
}
