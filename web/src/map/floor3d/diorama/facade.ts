// The outside of one floor, in the building's style: a glass curtain wall,
// masonry with windows, a concrete grid, or glass behind timber fins. All of
// it follows the floor's outline, so any building can wear any style.
import * as THREE from 'three'
import type { XY } from '../frame'
import { SLAB, STOREY } from '../scene'
import type { Part } from './furniture'
import { bands, extrude, instanced, mesh, open, std } from './kit'
import type { BuildingStyle } from './styles'

/** Walk the outside of a ring every `step` metres, with the wall's direction and its outward side. */
function alongWalls(ring: XY[], step: number, each: (x: number, y: number, rot: number, out: XY) => void, margin = 0.6) {
  const pts = open(ring)
  let area = 0
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i]
    const [x2, y2] = pts[(i + 1) % pts.length]
    area += x1 * y2 - x2 * y1
  }
  // A ring drawn anticlockwise has a positive area; the outside of each wall is then on its right.
  const ccw = area > 0
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len < step * 0.6) return
    const dx = (b[0] - a[0]) / len
    const dy = (b[1] - a[1]) / len
    const out: XY = ccw ? [dy, -dx] : [-dy, dx]
    const n = Math.max(1, Math.floor((len - 2 * margin) / step))
    const start = (len - (n - 1) * step) / 2
    for (let k = 0; k < n; k++) {
      const t = start + k * step
      each(a[0] + dx * t, a[1] + dy * t, Math.atan2(dy, dx), out)
    }
  })
}

export type Facade = { glass: THREE.MeshStandardMaterial; frame: THREE.MeshStandardMaterial[] }

export function buildFacade(group: THREE.Group, outline: XY[][][], style: BuildingStyle, top: boolean): Facade {
  const outer = outline.map((poly) => [poly[0]])
  const rings = outer.map(([ring]) => ring)
  const glass = new THREE.MeshStandardMaterial({
    color: style.glass, roughness: 0.05, metalness: 0.3, transparent: true, opacity: style.glassOpacity, depthWrite: false,
    emissive: '#FFC27A', emissiveIntensity: 0, envMapIntensity: 1.4,
  })
  const wall = std(style.wall, { roughness: 0.75 })
  const frame = std(style.frame, { roughness: style.facade === 'timber' ? 0.7 : 0.45, metalness: style.facade === 'glass' ? 0.35 : 0 })
  const parts: Part[] = []
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, shadows = true) => group.add(mesh(geo, mat, shadows))
  const band = (t: number, h: number, z: number, mat: THREE.Material, shadows = true) => add(extrude(outer.flatMap((r) => bands(r, t)), h, z), mat, shadows)
  const height = STOREY - SLAB

  if (style.facade === 'glass') {
    const spandrel = 0.62
    band(0.1, height - spandrel, SLAB, glass, false)
    band(0.34, spandrel - 0.04, STOREY - spandrel, wall)
    for (const ring of rings) alongWalls(ring, 1.8, (x, y, rot) => parts.push({ shape: 'box', x, y, z: SLAB + (height - spandrel) / 2, sx: 0.14, sy: 0.24, sz: height - spandrel, rot, colour: '#FFFFFF' }), 0)
  } else if (style.facade === 'timber') {
    const cap = 0.3
    band(0.1, height - cap, SLAB, glass, false)
    band(0.4, cap - 0.04, STOREY - cap, wall)
    for (const ring of rings) {
      alongWalls(ring, 1.05, (x, y, rot, out) => parts.push({ shape: 'box', x: x + out[0] * 0.32, y: y + out[1] * 0.32, z: SLAB + (height - cap) / 2, sx: 0.12, sy: 0.55, sz: height - cap, rot, colour: '#FFFFFF' }), 0.3)
    }
  } else if (style.facade === 'concrete') {
    const beam = 1.1
    band(0.1, height - beam, SLAB, glass, false)
    band(0.7, beam - 0.04, STOREY - beam, wall)
    for (const ring of rings) {
      alongWalls(ring, 3.4, (x, y, rot, out) => parts.push({ shape: 'box', x: x + out[0] * 0.2, y: y + out[1] * 0.2, z: SLAB + height / 2, sx: 0.75, sy: 0.75, sz: height, rot, colour: '#FFFFFF' }), 0.4)
    }
  } else {
    // Masonry: a solid wall with tall windows, white frames and stone sills.
    band(0.4, height - 0.02, SLAB, wall)
    const sill: Part[] = []
    const windows: Part[] = []
    for (const ring of rings) {
      alongWalls(ring, 3.1, (x, y, rot, out) => {
        const at = (d: number): [number, number] => [x + out[0] * d, y + out[1] * d]
        const [fx, fy] = at(0.22)
        parts.push({ shape: 'box', x: fx, y: fy, z: SLAB + 1.85, sx: 1.5, sy: 0.08, sz: 2.4, rot, colour: '#FFFFFF' })
        const [gx, gy] = at(0.27)
        windows.push({ shape: 'box', x: gx, y: gy, z: SLAB + 1.85, sx: 1.22, sy: 0.06, sz: 2.12, rot, colour: '#FFFFFF' })
        // A glazing bar across the middle of each window.
        parts.push({ shape: 'box', x: gx, y: gy, z: SLAB + 1.85, sx: 1.22, sy: 0.1, sz: 0.07, rot, colour: '#FFFFFF' })
        const [sx, sy] = at(0.32)
        sill.push({ shape: 'box', x: sx, y: sy, z: SLAB + 0.6, sx: 1.7, sy: 0.3, sz: 0.12, rot, colour: '#FFFFFF' })
      }, 1.2)
    }
    const win = instanced(windows, 'box', glass)
    if (win) {
      win.castShadow = false
      group.add(win)
    }
    const sills = instanced(sill, 'box', wall)
    if (sills) group.add(sills)
    // A string course at each floor, and a deep cornice at the top.
    band(0.62, 0.22, STOREY - 0.24, wall)
    if (top) band(1.1, 0.55, STOREY - 0.1, wall)
  }
  const m = instanced(parts, 'box', frame)
  if (m) group.add(m)
  return { glass, frame: [wall, frame] }
}
