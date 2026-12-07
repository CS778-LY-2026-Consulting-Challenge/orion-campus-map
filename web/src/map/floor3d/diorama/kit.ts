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

export const UNIT = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 18).rotateX(Math.PI / 2),
  leaf: lumpy(),
  // Three open sides: the cheapest blade that still looks solid from every angle.
  blade: new THREE.ConeGeometry(0.5, 1, 3, 1, true).rotateX(Math.PI / 2),
  disc: new THREE.CircleGeometry(0.5, 7),
  rock: new THREE.IcosahedronGeometry(0.5, 0),
}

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
